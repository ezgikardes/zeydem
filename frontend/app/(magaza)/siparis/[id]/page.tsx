import Link from "next/link";
import { notFound } from "next/navigation";
import ClearCart from "../../../../src/components/ClearCart";
import { BACKEND_TIMEOUT_MS } from "../../../../src/lib/backend";
import { formatAmount, formatPrice } from "../../../../src/lib/format";
import styles from "./page.module.css";

// GET /orders/{id}, as the contract sends it. No customer details: anyone with the link can open it.
type Order = {
  id: string;
  number: number;
  status: string;
  lines: {
    name: string;
    amount: number;
    unit: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  total: string;
};

type Props = {
  params: Promise<{ id: string }>;
  // ?yeni=1: the customer has just come back from iyzico with this order paid
  searchParams: Promise<{ yeni?: string }>;
};

// Runs on the server, on every visit, so a reload or a shared link shows the same order
export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { yeni } = await searchParams;
  const response = await fetch(
    `${process.env.BACKEND_URL}/orders/${encodeURIComponent(id)}`,
    { signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS) },
  );
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error(`Backend answered ${response.status} for /orders/${id}`);
  }
  const order: Order = await response.json();
  // Not paid yet, so not "alındı": the same answer as an order that does not exist
  if (order.status !== "PAID") {
    notFound();
  }

  // The prices and the total are the server's: what was charged, not the cart's
  return (
    <main className={styles.page}>
      {yeni === "1" && <ClearCart />}
      <div className={styles.box}>
        <p
          className={styles.tick}
          aria-hidden="true">
          ✓
        </p>
        <h1 className={styles.title}>Siparişiniz alındı</h1>
        <p className={styles.number}>{`Sipariş no: ${order.number}`}</p>
        <ul className={styles.lines}>
          {order.lines.map((line, index) => (
            <li
              key={index}
              className={styles.line}>
              <span>
                {`${line.name} ${formatAmount(line.amount, line.unit)} × ${line.quantity}`}
              </span>
              <span className={styles.money}>{formatPrice(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <p className={styles.total}>
          <span>Toplam</span>
          <span className={styles.money}>{formatPrice(order.total)}</span>
        </p>
        <Link
          className={styles.home}
          href="/">
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
