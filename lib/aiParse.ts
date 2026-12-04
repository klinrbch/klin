import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { parseJob, type JobSpec } from "./planner";

// Reads a job description with a small AI model through Vercel AI Gateway.
// The model only turns words into numbers; every price still comes from the cost engine.
// On Vercel, AI Gateway signs in automatically (OIDC). Elsewhere, set AI_GATEWAY_API_KEY.

const MODEL = process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash-lite";

const schema = z.object({
  task: z.enum(["inference", "lora", "finetune", "pretrain"]).describe("inference = run/serve/host a model for users; lora = LoRA or QLoRA fine-tune; finetune = full fine-tune or training on own data; pretrain = train from scratch"),
  modelParamsBillions: z.number().nullable().describe("Model size in billions of parameters. Use known sizes for named models (Llama 3 8B = 8, Mistral 7B = 7, SDXL ~ 3.5, Flux ~ 12). Null if unknown."),
  quantBits: z.enum(["16", "8", "4"]).describe("16 unless the user mentions 8-bit/FP8/INT8 (8) or 4-bit/QLoRA/GPTQ/AWQ (4)"),
  samples: z.number().nullable().describe("Number of training examples, rows or images. Null if not given."),
  epochs: z.number().nullable(),
  trainTokensBillions: z.number().nullable().describe("Total training tokens in billions, only if the user gives a token count."),
  serveHours: z.number().nullable().describe("For inference: how long the model should run, in hours (a week = 168, a month = 730). Null if not given."),
  deadlineHours: z.number().nullable().describe("Hours from now until the job must be done, using the current local time given. Null if not given."),
  budgetUsd: z.number().nullable().describe("Maximum spend in US dollars. Null if not given."),
  assumptions: z.array(z.string()).max(3).describe("Short, plain-English notes on anything you had to assume, written to the user, e.g. 'You didn't give a model size, so I assumed 8B.'"),
});

const cache = new Map<string, JobSpec>();

export async function aiParseJob(text: string, localTime: string): Promise<JobSpec> {
  const key = `${text}|${localTime.slice(0, 13)}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema }),
    temperature: 0,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(8000),
    system:
      "You read GPU job requests for KLIN, a GPU price comparison site. Extract the job's facts into the schema. Never invent numbers the user did not imply; use null instead. Keep assumptions short and friendly.",
    prompt: `Current local time for the user: ${localTime}\n\nJob request: """${text}"""`,
  });

  // Start from the rule-based reading so every field has a sane default, then apply what the AI understood.
  const when = new Date(localTime.split(" ")[0]);
  const base = parseJob(text, Number.isNaN(when.getTime()) ? new Date() : when);
  const pos = (n: number | null | undefined, max: number) => (n != null && Number.isFinite(n) && n > 0 && n <= max ? n : null);

  const task = output.task;
  const paramsB = pos(output.modelParamsBillions, 2000) ?? (task === base.task ? base.paramsB : 8);
  const samples = pos(output.samples, 1e10) ?? (task === "inference" || task === "pretrain" ? base.samples : 20000);
  const epochs = pos(output.epochs, 100) ?? 3;
  let trainTokensB = pos(output.trainTokensBillions, 1e5) ?? (samples * base.tokensPerSample * epochs) / 1e9;
  if (task === "pretrain" && !output.trainTokensBillions) trainTokensB = 20 * paramsB;
  const serveHours = pos(output.serveHours, 24 * 365) ?? 24;
  const deadlineHours = pos(output.deadlineHours, 24 * 365) ?? (task === "inference" ? serveHours : 72);

  const notes = [...output.assumptions];
  if (task === "inference" && !output.serveHours) notes.push("No serving period given, so I priced 24 hours.");
  if (task !== "inference" && !output.deadlineHours) notes.push("No deadline given, so I allowed 72 hours.");

  const spec: JobSpec = {
    task,
    paramsB,
    quantBits: Number(output.quantBits) as 16 | 8 | 4,
    samples,
    tokensPerSample: base.tokensPerSample,
    epochs,
    trainTokensB,
    serveHours,
    deadlineHours,
    budget: pos(output.budgetUsd, 1e8),
    notes: notes.slice(0, 3),
  };

  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  cache.set(key, spec);
  return spec;
}
