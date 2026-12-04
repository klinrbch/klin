"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { explorerUrl } from "@/lib/config";
import { gpuById, offers, providerById } from "@/lib/data";
import { loadOrders, type Order } from "@/lib/orders";
import { short } from "@/components/WalletButton";

export function Rentals() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => setOrders(loadOrders()), []);
  if (!orders) return null;
  if (orders.length === 0) {
    return (
      <div className="card stack">
        <p>No rentals yet. Describe a job to get priced plans, then rent the one you like.</p>
        <p><Link className="btn" href="/compose">Plan a job</Link></p>
      </div>
    );
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Order</th><th>Hardware</th><th className="num">Hours</th><th className="num">Paid</th><th>Status</th><th>Placed</th><th>Payment</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const offer = offers.find((x) => x.id === o.offerId);
            return (
              <tr key={o.id}>
                <td><b>{o.id}</b></td>
                <td>{offer ? `${offer.gpuCount * o.nodes}x ${gpuById(offer.gpuId).name}, ${providerById(offer.providerId).name}` : o.offerId}</td>
                <td className="num">{o.hours}</td>
                <td className="num">{o.totalUsdc.toFixed(2)} USDC</td>
                <td><span className={`tag ${o.mode === "demo" ? "" : "good"}`}>{o.status}</span></td>
                <td>{new Date(o.createdAt).toLocaleString()}</td>
                <td>{o.txHash ? <a href={`${explorerUrl}/tx/${o.txHash}`} target="_blank" rel="noreferrer">{short(o.txHash)}</a> : "Demo"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
