"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../../app/yonetim/giris/actions";
import styles from "./LoginForm.module.css";

const MESSAGES = {
  credentials: "Kullanıcı adı ya da şifre yanlış.",
  unavailable: "Şu an giriş yapılamıyor, biraz sonra tekrar deneyin.",
};

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className={styles.form}>
      <h1 className={styles.title}>Üretici girişi</h1>
      <label className={styles.field}>
        Kullanıcı adı
        <input
          className={styles.input}
          type="text"
          name="username"
          autoComplete="username"
          defaultValue={state.username}
          required
        />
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
      {/* Removed while sending, so that a repeated error is read out again */}
      {state.error && !pending && (
        <p role="alert" className={styles.alert}>
          {MESSAGES[state.error]}
        </p>
      )}
      <button className={styles.submit} type="submit" disabled={pending}>
        Giriş yap
      </button>
    </form>
  );
}
