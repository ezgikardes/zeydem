import Link from "next/link";
import styles from "./page.module.css";

// A placeholder until almonds have their own page.
export default function AlmondPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Badem</h1>
      <p>Çiğ bademimiz yakında burada; şimdilik tüm ürünlerimize göz atabilirsiniz.</p>
      <Link href="/urunler" className={styles.link}>
        Ürünleri gör
      </Link>
    </main>
  );
}
