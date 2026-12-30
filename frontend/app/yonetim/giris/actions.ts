"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";

export type LoginState = { error?: "credentials" | "unavailable"; username?: string };

// useActionState passes the previous state first; login does not need it
export async function login(previous: LoginState, form: FormData): Promise<LoginState> {
  const session = await askBackend(form);
  if (!session) {
    return {};
  }

  (await cookies()).set("zeydem_admin", session, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/yonetim",
  });
  // Outside askBackend's try: redirect works by throwing, and a catch would swallow it
  redirect("/yonetim/siparisler");
}

async function askBackend(form: FormData): Promise<string | undefined> {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    return sessionId(response);
  } catch (error) {
    // No connection, or the time limit ran out; the error carries no part of the body
    console.error("POST /admin/login failed", error);
    return undefined;
  }
}

// "JSESSIONID=abc; Path=/; HttpOnly" → "abc"
function sessionId(response: Response): string | undefined {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .find((pair) => pair.startsWith("JSESSIONID="))
    ?.slice("JSESSIONID=".length);
}
