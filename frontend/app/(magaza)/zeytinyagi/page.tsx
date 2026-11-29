import Link from "next/link";
import Features from "../../../src/components/Features";
import Tips from "../../../src/components/Tips";
import styles from "./page.module.css";

// Information only; the products themselves are on /urunler.
export default function OliveOilPage() {
  return (
    <main>
      <Features />
      <Tips />
      {/* On the same white ground as the section above, so the button reads as its ending */}
      <div className={styles.more}>
        <Link href="/urunler" className={styles.link}>
          Zeytinyağlarımızı gör
        </Link>
      </div>
    </main>
  );
}
