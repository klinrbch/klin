import { gpuById, type Offer } from "./data";
import { runCost, type CostBreakdown } from "./cost";

// Step 1 reads the job with simple rules. Step 3 swaps this parser for an LLM
// that returns the same JobSpec shape, so the rest of the planner stays the same.

export type Task = "inference" | "lora" | "finetune" | "pretrain";

export type JobSpec = {
  task: Task;
  paramsB: number;
  quantBits: 16 | 8 | 4;
  samples: number;
  tokensPerSample: number;
  epochs: number;
  trainTokensB: number; // billions of tokens processed in total
  serveHours: number; // inference only
  deadlineHours: number;
  budget: number | null;
  notes: string[]; // assumptions the planner made, shown to the user
};

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function num(s: string) {
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*(k|m|b)?/i);
  if (!m) return NaN;
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] || "").toLowerCase() as "k" | "m" | "b"] ?? 1;
  return parseFloat(m[1]) * mult;
}

export function parseJob(text: string, now = new Date()): JobSpec {
  const t = text.toLowerCase();
  const notes: string[] = [];

  let task: Task = "inference";
  if (/\b(q?lora|adapter)\b/.test(t)) task = "lora";
  else if (/pre-?train|from scratch/.test(t)) task = "pretrain";
  else if (/fine-?tun|\btrain(ing)?\b/.test(t)) task = "finetune";
  else if (/\b(serve|serving|inference|host|hosting|deploy|run|running|chat|chatbot|bot|assistant|api|endpoint|website|app|generate|generation)\b/.test(t)) task = "inference";
  else notes.push("I couldn't tell what kind of job this is, so I priced serving a model. Say \"fine-tune\", \"LoRA\" or \"serve\" to change it.");

  const pm = t.match(/(\d+(?:\.\d+)?)\s*b\b(?!\s*tokens)/);
  let paramsB = pm ? parseFloat(pm[1]) : NaN;
  if (!pm) {
    paramsB = /\b(image|images|diffusion|sdxl|flux|photo|picture)\b/.test(t) ? 3 : 8;
    notes.push(`No model size given, so I assumed ${paramsB}B parameters. Add one like "70B" to change it.`);
  }

  let quantBits: 16 | 8 | 4 = 16;
  if (/4-?bit|int4|qlora|awq|gptq/.test(t)) quantBits = 4;
  else if (/8-?bit|int8|fp8/.test(t)) quantBits = 8;

  const sm = t.match(/([\d.,]+\s*[km]?)\s*(samples|examples|rows|pairs|images|documents|docs)/);
  const samples = sm ? num(sm[1]) : 20000;
  if (!sm && task !== "inference" && task !== "pretrain") notes.push("No dataset size given, so I assumed 20k samples.");

  const em = t.match(/(\d+)\s*epochs?/);
  const epochs = em ? parseInt(em[1]) : 3;
  const tokensPerSample = 512;

  let trainTokensB = (samples * tokensPerSample * epochs) / 1e9;
  const tm = t.match(/([\d.,]+\s*[kmb]?)\s*tokens/);
  if (tm) trainTokensB = num(tm[1]) / 1e9;
  else if (task === "pretrain") {
    trainTokensB = 20 * paramsB;
    notes.push(`No token count given, so I used about 20 tokens per parameter (${trainTokensB.toFixed(0)}B tokens).`);
  }

  let serveHours = 24;
  const fm = t.match(/for\s+(?:(?:up to|under|less than)\s+)?(a|an|one|\d+)\s*(hours?|days?|weeks?|months?)/);
  if (fm) {
    const n = /^\d/.test(fm[1]) ? parseInt(fm[1]) : 1;
    serveHours = n * ({ h: 1, d: 24, w: 168, m: 730 }[fm[2][0] as "h" | "d" | "w" | "m"]);
  } else if (task === "inference") notes.push("No serving period given, so I priced 24 hours.");

  let deadlineHours = task === "inference" ? serveHours : 72;
  const within = t.match(/(?:in|within|under|less than)\s+(?:(?:under|less than)\s+)?(a|an|one|\d+)\s*(hours?|days?|weeks?)/);
  const byDay = t.match(/by\s+(tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
  if (within) {
    const n = /^\d/.test(within[1]) ? parseInt(within[1]) : 1;
    deadlineHours = n * ({ h: 1, d: 24, w: 168 }[within[2][0] as "h" | "d" | "w"]);
  } else if (byDay) {
    const target = new Date(now);
    if (byDay[1] === "tonight") target.setHours(23, 0, 0, 0);
    else if (byDay[1] === "tomorrow") {
      target.setDate(target.getDate() + 1);
      target.setHours(18, 0, 0, 0);
    } else {
      const want = DAYS.indexOf(byDay[1]);
      let add = (want - now.getDay() + 7) % 7;
      if (add === 0) add = 7;
      target.setDate(target.getDate() + add);
      target.setHours(18, 0, 0, 0);
    }
    deadlineHours = Math.max(1, Math.round((target.getTime() - now.getTime()) / 36e5));
  } else if (task !== "inference") notes.push("No deadline given, so I allowed 72 hours.");

  const bm = t.match(/(?:under|below|max(?:imum)?|budget(?: of)?|less than|up to)\s*\$?\s*([\d.,]+\s*k?)(?![.,]?\d|k\b|\s*[km]?\s*(?:hours?|hrs?|minutes?|days?|weeks?|months?|samples|examples|rows|pairs|images|documents|docs|tokens|epochs?|gpus?|b\b|-?bit))/) || t.match(/\$\s*([\d.,]+\s*k?)/);
  const budget = bm ? num(bm[1]) : null;

  return { task, paramsB, quantBits, samples, tokensPerSample, epochs, trainTokensB, serveHours, deadlineHours, budget, notes };
}

// GPU memory the job needs, in GB.
export function memoryNeedGb(s: JobSpec) {
  const bytes = s.quantBits / 8;
  switch (s.task) {
    case "inference":
      return s.paramsB * bytes * 1.25 + 2;
    case "lora":
      return s.paramsB * (s.quantBits === 4 ? 0.5 : 2) * 1.3 + 6;
    default:
      return s.paramsB * 16 * 1.1; // weights, gradients and Adam state in mixed precision
  }
}

// Model FLOPs utilization we assume when turning TFLOPS into real speed.
const MFU = 0.38;

export function computeHours(s: JobSpec, offer: Offer, nodes: number) {
  if (s.task === "inference") return s.serveHours;
  const flopsPerToken = (s.task === "lora" ? 4 : 6) * s.paramsB * 1e9;
  const totalFlops = flopsPerToken * s.trainTokensB * 1e9;
  const gpus = offer.gpuCount * nodes;
  const scaling = nodes > 1 ? 0.9 : 1;
  const perSecond = gpuById(offer.gpuId).tflops * 1e12 * MFU * gpus * scaling;
  return Math.max(0.5, totalFlops / perSecond / 3600);
}

export type Plan = {
  offer: Offer;
  nodes: number;
  hours: number;
  cost: CostBreakdown;
  fitsDeadline: boolean;
  fitsBudget: boolean;
};

// Rough chance a run gets interrupted, from what the offer says about its host.
// Datacenter capacity rarely drops; community hosts vary, and Vast publishes each host's uptime.
export function offerRisk(o: Offer) {
  if (o.tier === "Datacenter") return 0.01;
  return 0.04 + (o.hostReliability != null ? Math.max(0, 1 - o.hostReliability) : 0.03);
}

export function planJob(s: JobSpec, offers: Offer[]) {
  const need = memoryNeedGb(s);
  const checkpointGb = s.paramsB * 2;
  const storageGb = Math.max(100, checkpointGb * 3 + 50);
  const egressGb = s.task === "inference" ? 50 : checkpointGb;
  const plans: Plan[] = [];

  for (const offer of offers) {
    const vram = gpuById(offer.gpuId).vramGb;
    const gpusNeeded = Math.ceil(need / vram);
    let nodes = Math.ceil(gpusNeeded / offer.gpuCount);
    const maxNodes = Math.min(4, offer.available ?? 4);
    if (nodes > maxNodes) continue;
    if (offer.gpuCount === 8 && gpusNeeded <= 2 && s.task !== "pretrain") continue; // don't rent 8 GPUs for a small job
    let hours = computeHours(s, offer, nodes);
    // For training, add nodes when that is what it takes to hit the deadline.
    while (s.task !== "inference" && hours > s.deadlineHours && nodes < maxNodes) {
      nodes += 1;
      hours = computeHours(s, offer, nodes);
    }
    const cost = runCost({ offer, nodes, hours, storageGb, egressGb });
    plans.push({
      offer,
      nodes,
      hours,
      cost,
      fitsDeadline: hours <= s.deadlineHours,
      fitsBudget: s.budget == null || cost.total <= s.budget,
    });
  }

  const ok = plans.filter((p) => p.fitsDeadline && p.fitsBudget);
  const pool = ok.length ? ok : plans.filter((p) => p.fitsDeadline);
  const pick = (score: (p: Plan) => number) => [...pool].sort((a, b) => score(a) - score(b))[0];

  const cheapest = pick((p) => p.cost.total);
  // Serving jobs run for a fixed time, so speed means nothing there: pick the most reliable host instead.
  const fastest =
    s.task === "inference"
      ? pick((p) => offerRisk(p.offer) * 1e4 + p.cost.total / 1e4)
      : pick((p) => p.hours + p.cost.total / 1e7);
  const minCost = cheapest?.cost.total ?? 1;
  const minHours = fastest?.hours ?? 1;
  const balanced = pick((p) => {
    const reliability = 1 + offerRisk(p.offer) * 4;
    return (p.cost.total / minCost + p.hours / minHours) * reliability;
  });

  return {
    memoryNeedGb: need,
    storageGb,
    egressGb,
    considered: plans.length,
    withinLimits: ok.length,
    cheapest,
    fastest,
    secondLabel: s.task === "inference" ? "Most reliable" : "Fastest",
    balanced,
    all: plans.sort((a, b) => a.cost.total - b.cost.total),
  };
}

export const taskLabel: Record<Task, string> = {
  inference: "Serve a model",
  lora: "LoRA fine-tune",
  finetune: "Full fine-tune",
  pretrain: "Pre-train",
};

export function hoursLabel(h: number) {
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 48) return `${h < 10 ? h.toFixed(1) : Math.round(h)} h`;
  return `${(h / 24).toFixed(1)} days`;
}
