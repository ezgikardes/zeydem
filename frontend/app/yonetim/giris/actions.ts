"use server";

import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";

export type LoginState = { failed: boolean };

// useActionState passes the previous state first; login does not need it
export async function login(previous: LoginState, form: FormData): Promise<LoginState> {
  await fetch(`${process.env.BACKEND_URL}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
  return { failed: true };
}
