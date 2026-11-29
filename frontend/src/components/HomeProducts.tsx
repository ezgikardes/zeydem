import Link from "next/link";
import type { Product } from "../lib/product";
import ProductGrid from "./ProductGrid";
import styles from "./HomeProducts.module.css";

// null means the page could not load the list; the rest of the home page still shows.
export default function HomeProducts({ products }: { products: Product[] | null }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Ürünlerimiz</h2>
      {products === null ? (
        <div className={styles.failed}>
          <p className={styles.text}>Ürünler şu an yüklenemedi.</p>
          <Link href="/urunler" className={styles.link}>
            Tüm ürünleri gör
          </Link>
        </div>
      ) : (
        <ProductGrid products={products} />
      )}
    </section>
  );
}
