"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { erc20Abi } from "viem";
import { useConnection, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { explorerUrl, feePercent, modeCopy, payMode, targetChain, treasury, usdcAddress } from "@/lib/config";
import { gpuById, offers, providerById } from "@/lib/data";
import { LIMITS, quote } from "@/lib/quote";
import { rate, usd } from "@/lib/cost";
import { saveOrder, type Order } from "@/lib/orders";
import { useWalletDialog } from "@/components/WalletDialog";
import { short } from "@/components/WalletButton";

type Offer = (typeof offers)[number];

export function Checkout({ offerId, nodes, hours }: { offerId: string; nodes: number; hours: number }) {
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return (
      <div className="stack">
        <h1>Pick a GPU first</h1>
        <p className="lede">That offer is no longer listed. Choose one from the market or plan a job.</p>
        <p><Link className="btn" href="/market">Open the market</Link></p>
      </div>
    );
  }
  return <CheckoutForm offer={offer} n0={nodes} h0={hours} />;
}

function CheckoutForm({ offer, n0, h0 }: { offer: Offer; n0: number; h0: number }) {
  const [nodes, setNodes] = useState(Math.min(Math.max(1, n0), offer?.available ?? 1));
  const [hours, setHours] = useState(Math.min(Math.max(1, h0), LIMITS.maxHours));
  const [storageGb, setStorageGb] = useState(100);
  const [email, setEmail] = useState("");
  const [mounted, setMounted] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const sent = useRef<string | null>(null);
  useEffect(() => setMounted(true), []);

  const { address, chainId, isConnected } = useConnection();
  const switchChain = useSwitchChain();
  const pay = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash: pay.data, chainId: targetChain.id });
  const { open } = useWalletDialog();
  const onChain = chainId === targetChain.id;

  const balance = useReadContract({
    address: usdcAddress,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: targetChain.id,
    query: { enabled: !!address && payMode !== "demo" },
  });

  const q = quote({ offerId: offer.id, nodes, hours, storageGb });
  const g = gpuById(offer.gpuId), p = providerById(offer.providerId);
  const ok = !("error" in q);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const short_ = ok && balance.data !== undefined && balance.data < q.units;

  async function confirm(txHash?: string) {
    if (!ok) return;
    setConfirming(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId: offer.id, nodes, hours, storageGb, email, payer: address, txHash }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The order could not be confirmed.");
      saveOrder(data.order);
      setOrder(data.order);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConfirming(false);
    }
  }

  // Once the payment is mined, confirm the order with the server exactly once.
  useEffect(() => {
    if (receipt.data?.status === "success" && pay.data && sent.current !== pay.data) {
      sent.current = pay.data;
      confirm(pay.data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.data, pay.data]);

  function startPayment() {
    if (!ok || !treasury) return;
    setError("");
    pay.mutate(
      { address: usdcAddress, abi: erc20Abi, functionName: "transfer", args: [treasury, q.units], chainId: targetChain.id },
      { onError: (e) => setError(e.message.includes("rejected") ? "You declined the payment in your wallet. Nothing was charged." : e.message.split("\n")[0]) },
    );
  }

  if (order) {
    return (
      <div className="stack" style={{ maxWidth: 680, ["--gap" as string]: "20px" }}>
        <h1>{order.mode === "demo" ? "Demo order placed" : "Payment received"}</h1>
        <p className="lede">
          {order.mode === "demo"
            ? "This was a demo, so no money moved and no GPUs were started."
            : `Your ${q.offer ? `${offer.gpuCount * nodes}x ${g.name}` : "GPUs"} are being set up. Access details go to ${order.email}, usually within the hour.`}
        </p>
        <div className="card">
          <dl className="receipt">
            <dt>Order</dt><dd><b>{order.id}</b></dd>
            <dt>Hardware</dt><dd>{offer.gpuCount * nodes}x {g.name}, {p.name} {offer.region}</dd>
            <dt>Time</dt><dd>{hours} hours</dd>
            <dt>Paid</dt><dd>{order.totalUsdc.toFixed(2)} USDC</dd>
            {order.txHash && (<><dt>Transaction</dt><dd><a href={`${explorerUrl}/tx/${order.txHash}`} target="_blank" rel="noreferrer">{short(order.txHash)}</a></dd></>)}
          </dl>
        </div>
        <p><Link className="btn" href="/rentals">See my rentals</Link></p>
      </div>
    );
  }

  const stage = !mounted || payMode === "demo" ? 0 : !isConnected ? 0 : !onChain ? 1 : receipt.isLoading || pay.isPending ? 2 : confirming ? 3 : 2;

  return (
    <div className="split" style={{ gridTemplateColumns: "1.2fr 1fr" }}>
      <div className="stack" style={{ ["--gap" as string]: "22px" }}>
        <p className={`mode${payMode === "live" ? " live" : ""}`}><b>{modeCopy[payMode].label}</b> {modeCopy[payMode].line}</p>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>Rent {offer.gpuCount * nodes}x {g.name}</h1>
        <p className="lede">{p.name}, {offer.region}. {g.vramGb} GB of memory per GPU at {rate(offer.pricePerGpuHour)} per GPU-hour.</p>

        <div className="fields">
          <div>
            <label htmlFor="c-nodes">Nodes of {offer.gpuCount}x {g.name}</label>
            <input id="c-nodes" type="number" min={1} max={offer.available} value={nodes} onChange={(e) => setNodes(Math.floor(Number(e.target.value)))} />
          </div>
          <div>
            <label htmlFor="c-hours">Hours</label>
            <input id="c-hours" type="number" min={1} max={LIMITS.maxHours} value={hours} onChange={(e) => setHours(Math.floor(Number(e.target.value)))} />
          </div>
          <div>
            <label htmlFor="c-storage">Disk, in GB</label>
            <input id="c-storage" type="number" min={0} max={LIMITS.maxStorageGb} step={10} value={storageGb} onChange={(e) => setStorageGb(Math.floor(Number(e.target.value)))} />
          </div>
        </div>
        <div>
          <label htmlFor="c-email">Email for your access details</label>
          <input id="c-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <p className="small muted" style={{ marginTop: 6 }}>We send the SSH and login details for your GPUs here. Nothing else.</p>
        </div>
      </div>

      <aside className="card stack" style={{ ["--gap" as string]: "18px", position: "sticky", top: 20 }}>
        <h2 style={{ fontSize: "1.4rem" }}>Your order</h2>
        {ok ? (
          <dl className="receipt">
            <dt>GPU time, {offer.gpuCount * nodes} GPUs × {hours} h</dt><dd>{usd(q.cost.compute)}</dd>
            <dt>Disk, {storageGb} GB</dt><dd>{usd(q.cost.storage)}</dd>
            {feePercent > 0 && (<><dt>KLIN fee, {feePercent}%</dt><dd>{usd(q.fee)}</dd></>)}
            <dt className="sum">Total</dt><dd className="sum">{q.total.toFixed(2)} USDC</dd>
          </dl>
        ) : (
          <p className="notice">{q.error}</p>
        )}

        {payMode !== "demo" && (
          <ol className="progress" aria-label="Payment steps">
            <li className={stage > 0 ? "done" : "now"}>Connect your wallet</li>
            <li className={stage > 1 ? "done" : stage === 1 ? "now" : ""}>Switch to {targetChain.name}</li>
            <li className={stage > 2 ? "done" : stage === 2 ? "now" : ""}>Pay in USDC</li>
            <li className={stage === 3 ? "now" : ""}>KLIN confirms the payment on-chain</li>
          </ol>
        )}

        {!mounted ? null : payMode === "demo" ? (
          <button className="btn" type="button" disabled={!ok || !emailOk || confirming} onClick={() => confirm()}>
            {confirming ? "Placing order…" : "Place demo order"}
          </button>
        ) : !isConnected ? (
          <button className="btn" type="button" onClick={open}>Connect wallet to pay</button>
        ) : !onChain ? (
          <button className="btn" type="button" onClick={() => switchChain.mutate({ chainId: targetChain.id })}>Switch to {targetChain.name}</button>
        ) : receipt.data?.status === "success" ? (
          <button className="btn" type="button" disabled={confirming} onClick={() => confirm(pay.data)}>{confirming ? "Confirming payment…" : "Confirm order"}</button>
        ) : (
          <button className="btn" type="button" disabled={!ok || !emailOk || pay.isPending || receipt.isLoading || short_} onClick={startPayment}>
            {pay.isPending ? "Approve in your wallet…" : receipt.isLoading ? "Waiting for the network…" : ok ? `Pay ${q.total.toFixed(2)} USDC` : "Pay"}
          </button>
        )}

        {mounted && isConnected && <p className="small muted">Paying from {short(address)}{balance.data !== undefined && <>, balance {(Number(balance.data) / 1e6).toFixed(2)} USDC</>}.</p>}
        {short_ && (
          <p className="small" role="alert" style={{ color: "var(--warn)" }}>
            Not enough USDC in this wallet.{payMode === "test" && <> Get free test USDC from the <a href="https://faucet.circle.com" target="_blank" rel="noreferrer">Circle faucet</a> (pick Base Sepolia).</>}
          </p>
        )}
        {!emailOk && ok && <p className="small muted">Add your email to continue.</p>}
        {error && <p className="small" role="alert" style={{ color: "var(--warn)" }}>{error}</p>}
        <p className="small muted">You pay KLIN directly from your wallet. KLIN never holds your keys, and the server re-checks the price and the payment before confirming.</p>
      </aside>
    </div>
  );
}
