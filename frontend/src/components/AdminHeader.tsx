import Link from "next/link";
import { logout } from "../../app/yonetim/actions";
import styles from "./AdminHeader.module.css";

export default function AdminHeader({ username }: { username?: string }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>Zeydem · Yönetim</span>
      {username && (
        <div className={styles.account}>
          <Link className={styles.link} href="/yonetim/siparisler">
            Siparişler
          </Link>
          <span>{username}</span>
          <form action={logout}>
            <button type="submit" className={styles.logout}>
              Çıkış yap
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
