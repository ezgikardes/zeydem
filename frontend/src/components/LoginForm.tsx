"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../../app/yonetim/giris/actions";
import styles from "./LoginForm.module.css";

export default function LoginForm() {
  const [, action, pending] = useActionState<LoginState, FormData>(login, { failed: false });

  return (
    <form action={action} className={styles.form}>
      <h1 className={styles.title}>Üretici girişi</h1>
      <label className={styles.field}>
        Kullanıcı adı
        <input className={styles.input} type="text" name="username" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        Şifre
        <input
          className={styles.input}
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className={styles.submit} type="submit" disabled={pending}>
        Giriş yap
      </button>
    </form>
  );
}
