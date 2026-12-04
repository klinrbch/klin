export type Order = {
  id: string;
  offerId: string;
  nodes: number;
  hours: number;
  storageGb: number;
  totalUsdc: number;
  email: string;
  payer: string;
  txHash: string | null;
  chainId: number | null;
  mode: "demo" | "test" | "live";
  status: "Simulated" | "Paid, setting up";
  createdAt: string;
};

const KEY = "klin-rentals";

export function loadOrders(): Order[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveOrder(o: Order) {
  const list = loadOrders().filter((x) => x.id !== o.id);
  localStorage.setItem(KEY, JSON.stringify([o, ...list]));
}
