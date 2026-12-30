"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";

export type LoginState = { error?: "credentials" | "unavailable"; username?: string };

// useActionState passes the previous state first; login does not need it
export async function login(previous: LoginState, form: FormData): Promise<LoginState> {
  const answer = await askBackend(form);
  if ("error" in answer) {
    // The username goes back because React empties the form after the action
    return { error: answer.error, username: String(form.get("username")) };
  }

  (await cookies()).set("zeydem_admin", answer.session, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/yonetim",
  });
  // Outside askBackend's try: redirect works by throwing, and a catch would swallow it
  redirect("/yonetim/siparisler");
}

async function askBackend(
  form: FormData,
): Promise<{ session: string } | { error: NonNullable<LoginState["error"]> }> {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    // 400 is a value of only spaces, which the producer also sees as wrong
    if (response.status === 401 || response.status === 400) {
      return { error: "credentials" };
    }
    const session = sessionId(response);
    if (response.status !== 204 || !session) {
      console.error("POST /admin/login answered", response.status);
      return { error: "unavailable" };
    }
    return { session };
  } catch (error) {
    // No connection, or the time limit ran out; the error carries no part of the body
    console.error("POST /admin/login failed", error);
    return { error: "unavailable" };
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
