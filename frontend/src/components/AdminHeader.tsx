import styles from "./AdminHeader.module.css";

export default function AdminHeader({ username }: { username?: string }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>Zeydem · Yönetim</span>
      {username && <span>{username}</span>}
    </header>
  );
}
