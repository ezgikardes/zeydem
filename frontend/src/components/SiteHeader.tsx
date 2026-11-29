"use client";

import Link from "next/link";
import logo from "../assets/logos/zeydem-logo.png";
import { useCart } from "./CartProvider";
import styles from "./SiteHeader.module.css";

export default function SiteHeader() {
  const { count } = useCart();

  return (
    <header className={styles.header}>
      {/* The home page's logo, so every page carries the same mark */}
      <Link className={styles.brand} href="/">
        <img className={styles.logo} src={logo.src} alt="Zeydem" />
      </Link>
      <nav className={styles.nav} aria-label="Ana menü">
        <Link className={styles.link} href="/urunler">
          Ürünler
        </Link>
        <Link className={styles.link} href="/zeytinyagi">
          Zeytinyağı
        </Link>
        <Link className={styles.link} href="/badem">
          Badem
        </Link>
        <Link className={styles.cart} href="/sepet">
          {`Sepet (${count})`}
        </Link>
      </nav>
    </header>
  );
}
