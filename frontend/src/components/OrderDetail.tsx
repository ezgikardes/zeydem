import Link from "next/link";
import { formatAmount, formatDateTime, formatPhone, formatPrice } from "../lib/format";
import { statusNames, type AdminOrderDetail } from "../lib/order";
import styles from "./OrderDetail.module.css";

export default function OrderDetail({ order }: { order: AdminOrderDetail }) {
  return (
    <main className={styles.main}>
      <Link className={styles.back} href="/yonetim/siparisler">
        ← Siparişler
      </Link>
      <h1 className={styles.title}>{`Sipariş ${order.number}`}</h1>
      <p className={styles.meta}>
        <span className={styles.date}>{formatDateTime(order.createdAt)}</span>
        <span className={styles.status}>{statusNames[order.status]}</span>
      </p>
      <div className={styles.boxes}>
        <section className={styles.box} aria-labelledby="customer-title">
          <h2 id="customer-title" className={styles.boxTitle}>
            Müşteri
          </h2>
          <p className={styles.text}>
            {order.customerName}
            <br />
            Telefon: {formatPhone(order.phone)}
          </p>
          <p className={styles.text}>
            Adres:
            <span className={styles.address}>{order.address}</span>
            {order.district} / {order.city}
          </p>
        </section>
        <section className={styles.box} aria-labelledby="lines-title">
          <h2 id="lines-title" className={styles.boxTitle}>
            Ürünler
          </h2>
          <ul className={styles.lines}>
            {order.lines.map((line, index) => (
              <li key={index} className={styles.line}>
                <span>{`${line.name} ${formatAmount(line.amount, line.unit)} × ${line.quantity}`}</span>
                <span className={styles.money}>{formatPrice(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}>
            <span>Toplam</span>
            <span className={styles.money}>{formatPrice(order.total)}</span>
          </p>
        </section>
      </div>
    </main>
  );
}
