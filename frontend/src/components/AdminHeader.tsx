import { logout } from "../../app/yonetim/actions";
import styles from "./AdminHeader.module.css";

export default function AdminHeader({ username }: { username?: string }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>Zeydem · Yönetim</span>
      {username && (
        <div className={styles.account}>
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
