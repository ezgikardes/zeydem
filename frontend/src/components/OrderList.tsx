import Link from "next/link";
import { statusNames, type AdminOrder } from "../lib/order";
import { formatDateTime, formatPrice } from "../lib/format";
import styles from "./OrderList.module.css";

export default function OrderList({ orders }: { orders: AdminOrder[] }) {
  if (orders.length === 0) {
    return <p className={styles.empty}>Henüz sipariş yok</p>;
  }
  return (
    // Focusable so that a keyboard can scroll the box on a narrow screen
    <div className={styles.scroll} role="region" aria-label="Sipariş listesi" tabIndex={0}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Sipariş no</th>
            <th scope="col">Tarih</th>
            <th scope="col">Müşteri</th>
            <th scope="col">Toplam</th>
            <th scope="col">Durum</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.number}>
              <td>
                <Link className={styles.rowLink} href={`/yonetim/siparisler/${order.number}`}>
                  {order.number}
                </Link>
              </td>
              <td className={styles.oneLine}>{formatDateTime(order.createdAt)}</td>
              <td>{order.customerName}</td>
              <td className={styles.oneLine}>{formatPrice(order.total)}</td>
              <td>{statusNames[order.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
