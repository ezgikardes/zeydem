import Link from "next/link";
import AdminHeader from "../../../../src/components/AdminHeader";
import styles from "./not-found.module.css";

export default function OrderNotFound() {
  return (
    <>
      <AdminHeader />
      <main className={styles.main}>
        <Link className={styles.back} href="/yonetim/siparisler">
          ← Siparişler
        </Link>
        <h1 className={styles.title}>Sipariş bulunamadı</h1>
      </main>
    </>
  );
}
