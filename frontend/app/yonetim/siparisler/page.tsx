import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminHeader from "../../../src/components/AdminHeader";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";
import styles from "./page.module.css";

export default async function OrdersPage() {
  const session = (await cookies()).get("zeydem_admin")?.value;
  if (!session) {
    redirect("/yonetim/giris");
  }
  const response = await fetch(`${process.env.BACKEND_URL}/admin/me`, {
    headers: { Cookie: `JSESSIONID=${session}` },
    // The answer depends on who asks, so Next.js must never keep it
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
  if (response.status === 401) {
    redirect("/yonetim/giris");
  }
  if (!response.ok) {
    throw new Error(`Backend answered ${response.status} for /admin/me`);
  }
  const producer: { username: string } = await response.json();

  return (
    <>
      <AdminHeader username={producer.username} />
      <main className={styles.main}>
        <h1 className={styles.title}>Siparişler</h1>
      </main>
    </>
  );
}
