import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { Offer } from "./data";

// Postgres (Neon, added from the Vercel Marketplace) holds price history, open calls and run reports.
// Without DATABASE_URL the site still works: live prices show, and the stored features say they are off.
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
export const hasDb = Boolean(url);

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

function db() {
  if (!url) throw new Error("No database is connected");
  client ??= neon(url);
  ready ??= migrate(client).catch((e) => {
    ready = null;
    throw e;
  });
  return { sql: client, ready };
}

async function migrate(sql: NeonQueryFunction<false, false>) {
  await sql`create table if not exists price_snapshots (
    taken_at timestamptz not null default now(),
    gpu_id text not null,
    low numeric not null,
    median numeric not null,
    offers int not null
  )`;
  await sql`create index if not exists price_snapshots_gpu_time on price_snapshots (gpu_id, taken_at)`;
  await sql`create table if not exists open_calls (
    id text primary key,
    created_at timestamptz not null default now(),
    closes_at timestamptz not null,
    title text not null,
    job text not null,
    gpu_id text,
    gpu_count int not null default 1,
    max_price numeric,
    owner_hash text not null,
    ip_hash text not null default '',
    removed boolean not null default false
  )`;
  await sql`create table if not exists run_reports (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    provider_id text not null,
    gpu_id text not null,
    hours numeric not null,
    estimated numeric not null,
    actual numeric not null,
    interrupted boolean not null,
    start_minutes int,
    ip_hash text not null
  )`;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Saves the cheapest and median price per GPU, at most once every 55 minutes.
export async function recordSnapshot(offers: Offer[]) {
  if (!hasDb) return;
  const { sql, ready } = db();
  await ready;
  const last = await sql`select max(taken_at) as t from price_snapshots`;
  const t = last[0]?.t ? new Date(last[0].t as string).getTime() : 0;
  if (Date.now() - t < 55 * 60 * 1000) return;
  const live = offers.filter((o) => o.priceType === "Live");
  const ids = [...new Set(live.map((o) => o.gpuId))];
  for (const gpuId of ids) {
    const prices = live.filter((o) => o.gpuId === gpuId).map((o) => o.pricePerGpuHour);
    await sql`insert into price_snapshots (gpu_id, low, median, offers) values (${gpuId}, ${Math.min(...prices)}, ${median(prices)}, ${prices.length})`;
  }
}

export type HistoryPoint = { date: string; low: number; median: number };

export async function getHistory(days = 90): Promise<Record<string, HistoryPoint[]>> {
  if (!hasDb) return {};
  const { sql, ready } = db();
  await ready;
  const rows = await sql`
    select gpu_id, to_char(date_trunc('day', taken_at), 'YYYY-MM-DD') as day, min(low)::float as low, avg(median)::float as median
    from price_snapshots
    where taken_at > now() - make_interval(days => ${days})
    group by gpu_id, day order by day`;
  const out: Record<string, HistoryPoint[]> = {};
  for (const r of rows) {
    (out[r.gpu_id as string] ||= []).push({ date: r.day as string, low: Math.round(Number(r.low) * 1000) / 1000, median: Math.round(Number(r.median) * 1000) / 1000 });
  }
  return out;
}

export type OpenCall = { id: string; createdAt: string; closesAt: string; title: string; job: string; gpuId: string | null; gpuCount: number; maxPrice: number | null };

export async function listOpenCalls(): Promise<OpenCall[]> {
  if (!hasDb) return [];
  const { sql, ready } = db();
  await ready;
  const rows = await sql`select id, created_at, closes_at, title, job, gpu_id, gpu_count, max_price from open_calls
    where not removed and closes_at > now() order by created_at desc limit 100`;
  return rows.map((r) => ({
    id: r.id as string,
    createdAt: new Date(r.created_at as string).toISOString(),
    closesAt: new Date(r.closes_at as string).toISOString(),
    title: r.title as string,
    job: r.job as string,
    gpuId: (r.gpu_id as string) || null,
    gpuCount: Number(r.gpu_count) || 1,
    maxPrice: r.max_price == null ? null : Number(r.max_price),
  }));
}

export async function createOpenCall(c: { id: string; days: number; title: string; job: string; gpuId: string | null; gpuCount: number; maxPrice: number | null; ownerHash: string; ipHash: string }) {
  const { sql, ready } = db();
  await ready;
  const recent = await sql`select count(*)::int as n from open_calls where ip_hash = ${c.ipHash} and created_at > now() - interval '1 day'`;
  if (Number(recent[0]?.n ?? 0) >= 5) return false;
  await sql`insert into open_calls (id, closes_at, title, job, gpu_id, gpu_count, max_price, owner_hash, ip_hash)
    values (${c.id}, now() + make_interval(days => ${c.days}), ${c.title}, ${c.job}, ${c.gpuId}, ${c.gpuCount}, ${c.maxPrice}, ${c.ownerHash}, ${c.ipHash})`;
  return true;
}

export async function removeOpenCall(id: string, ownerHash: string) {
  const { sql, ready } = db();
  await ready;
  const rows = await sql`update open_calls set removed = true where id = ${id} and owner_hash = ${ownerHash} returning id`;
  return rows.length > 0;
}

export async function addRunReport(r: { providerId: string; gpuId: string; hours: number; estimated: number; actual: number; interrupted: boolean; startMinutes: number | null; ipHash: string }) {
  const { sql, ready } = db();
  await ready;
  const recent = await sql`select count(*)::int as n from run_reports where ip_hash = ${r.ipHash} and created_at > now() - interval '1 day'`;
  if (Number(recent[0]?.n ?? 0) >= 10) return false;
  await sql`insert into run_reports (provider_id, gpu_id, hours, estimated, actual, interrupted, start_minutes, ip_hash)
    values (${r.providerId}, ${r.gpuId}, ${r.hours}, ${r.estimated}, ${r.actual}, ${r.interrupted}, ${r.startMinutes}, ${r.ipHash})`;
  return true;
}

// Rates stay hidden until this many different addresses have reported, so one person can't set a provider's score.
export const MIN_REPORTERS = 10;

export type ProviderStats = { providerId: string; reports: number; reporters: number; interruptionRate: number | null; accuracy: number | null; medianStartMinutes: number | null };

export async function providerStats(): Promise<Record<string, ProviderStats>> {
  if (!hasDb) return {};
  const { sql, ready } = db();
  await ready;
  // First boil each reporter's runs down to one row, so sending many reports adds no extra weight.
  const rows = await sql`
    with per_reporter as (
      select provider_id, count(*)::int as n,
        avg(case when interrupted then 1 else 0 end) as ir,
        percentile_cont(0.5) within group (order by actual / nullif(estimated, 0)) as acc,
        percentile_cont(0.5) within group (order by start_minutes) as start
      from run_reports where created_at > now() - interval '180 days' group by provider_id, ip_hash
    )
    select provider_id, sum(n)::int as n, count(*)::int as people,
      avg(ir)::float as ir,
      percentile_cont(0.5) within group (order by acc)::float as acc,
      percentile_cont(0.5) within group (order by start)::float as start
    from per_reporter group by provider_id`;
  const out: Record<string, ProviderStats> = {};
  for (const r of rows) {
    const enough = Number(r.people) >= MIN_REPORTERS;
    out[r.provider_id as string] = {
      providerId: r.provider_id as string,
      reports: Number(r.n),
      reporters: Number(r.people),
      interruptionRate: enough ? Number(r.ir) : null,
      accuracy: enough ? Number(r.acc) || 1 : null,
      medianStartMinutes: !enough || r.start == null ? null : Number(r.start),
    };
  }
  return out;
}
