import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminHeader from "../../../src/components/AdminHeader";
import OrderList from "../../../src/components/OrderList";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";
import type { AdminOrder } from "../../../src/lib/order";
import styles from "./page.module.css";

async function askAsProducer<T>(path: string, session: string): Promise<T> {
  const response = await fetch(`${process.env.BACKEND_URL}${path}`, {
    headers: { Cookie: `JSESSIONID=${session}` },
    // The answer depends on who asks, so Next.js must never keep it
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
  if (response.status === 401) {
    redirect("/yonetim/giris");
  }
  if (!response.ok) {
    throw new Error(`Backend answered ${response.status} for ${path}`);
  }
  return response.json();
}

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
