import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminHeader from "../../../src/components/AdminHeader";
import OrderList from "../../../src/components/OrderList";
import { askAsProducer } from "../../../src/lib/askAsProducer";
import type { AdminOrder } from "../../../src/lib/order";
import styles from "./page.module.css";

export default async function OrdersPage() {
  const session = (await cookies()).get("zeydem_admin")?.value;
  if (!session) {
    redirect("/yonetim/giris");
  }
  const producer = await askAsProducer<{ username: string }>("/admin/me", session);
  const orders = await askAsProducer<AdminOrder[]>("/admin/orders", session);

  return (
    <>
      <AdminHeader username={producer.username} />
      <main className={styles.main}>
        <h1 className={styles.title}>Siparişler</h1>
        <OrderList orders={orders} />
      </main>
    </>
  );
}
