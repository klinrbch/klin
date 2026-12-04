import { createHmac } from "node:crypto";
import { createPublicClient, decodeEventLog, erc20Abi, http, isAddress, isHash, zeroAddress, type Hash } from "viem";
import { payMode, targetChain, treasury, usdcAddress } from "@/lib/config";
import { quote } from "@/lib/quote";
import { gpuById, providerById } from "@/lib/data";
import type { Order } from "@/lib/orders";

// Confirms a GPU order. The server prices the order again and, outside demo mode,
// checks on-chain that the buyer's USDC really reached the KLIN treasury.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the order as JSON." }, { status: 400 });
  }

  const q = quote({
    offerId: String(body.offerId ?? ""),
    nodes: Number(body.nodes),
    hours: Number(body.hours),
    storageGb: Number(body.storageGb),
  });
  if ("error" in q) return Response.json({ error: q.error }, { status: 400 });

  const email = String(body.email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Add an email so we can send your GPU access details." }, { status: 400 });

  let payer = String(body.payer ?? "");
  if (payMode === "demo" && !isAddress(payer)) payer = zeroAddress;
  if (!isAddress(payer)) return Response.json({ error: "Connect a wallet first." }, { status: 400 });

  let txHash: Hash | null = null;
  if (payMode !== "demo") {
    const raw = String(body.txHash ?? "");
    if (!isHash(raw)) return Response.json({ error: "Missing payment transaction." }, { status: 400 });
    txHash = raw;
    const client = createPublicClient({ chain: targetChain, transport: http(process.env.RPC_URL || undefined) });
    let receipt;
    try {
      receipt = await client.waitForTransactionReceipt({ hash: txHash, timeout: 30_000 });
    } catch {
      return Response.json({ error: "We could not find your payment on-chain yet. Wait a minute and press Confirm again." }, { status: 404 });
    }
    if (receipt.status !== "success") return Response.json({ error: "That payment failed on-chain, so no order was placed." }, { status: 402 });

    const paid = receipt.logs.some((log) => {
      if (log.address.toLowerCase() !== usdcAddress.toLowerCase()) return false;
      try {
        const ev = decodeEventLog({ abi: erc20Abi, data: log.data, topics: log.topics });
        return (
          ev.eventName === "Transfer" &&
          ev.args.from.toLowerCase() === payer.toLowerCase() &&
          ev.args.to.toLowerCase() === treasury!.toLowerCase() &&
          ev.args.value >= q.units
        );
      } catch {
        return false;
      }
    });
    if (!paid) return Response.json({ error: `That transaction did not send ${q.total.toFixed(2)} USDC from your wallet to KLIN.` }, { status: 402 });
  }

  const order: Order = {
    // A paid order's id comes from its transaction, so one payment can never become two orders.
    id: txHash ? `KL-${txHash.slice(2, 10).toUpperCase()}` : `KL-DEMO-${Date.now().toString(36).toUpperCase()}`,
    offerId: q.offer.id,
    nodes: Number(body.nodes),
    hours: Number(body.hours),
    storageGb: Number(body.storageGb),
    totalUsdc: q.total,
    email,
    payer,
    txHash,
    chainId: txHash ? targetChain.id : null,
    mode: payMode,
    status: payMode === "demo" ? "Simulated" : "Paid, setting up",
    createdAt: new Date().toISOString(),
  };

  const secret = process.env.ORDER_SECRET;
  const signature = secret ? createHmac("sha256", secret).update(JSON.stringify(order)).digest("hex") : null;

  // Tell the operator about every paid order (a Discord or Slack incoming webhook works).
  const hook = process.env.ORDER_WEBHOOK_URL;
  if (hook && payMode !== "demo") {
    const g = gpuById(q.offer.gpuId), p = providerById(q.offer.providerId);
    const text = `New ${payMode} KLIN order ${order.id}: ${q.offer.gpuCount * order.nodes}x ${g.name} on ${p.name} (${q.offer.region}) for ${order.hours} h, ${order.storageGb} GB storage. Paid ${q.total.toFixed(2)} USDC. Contact ${email}. Tx ${targetChain.blockExplorers.default.url}/tx/${txHash}`;
    await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content: text, text }), signal: AbortSignal.timeout(5000) }).catch(() => {});
  }

  return Response.json({ order, signature });
}
