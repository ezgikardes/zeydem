import AdminHeader from "../../../src/components/AdminHeader";
import LoginForm from "../../../src/components/LoginForm";
import styles from "./page.module.css";

export default function LoginPage() {
  return (
    <>
      <AdminHeader />
      <main className={styles.main}>
        <LoginForm />
      </main>
    </>
  );
}
