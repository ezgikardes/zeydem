"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BACKEND_TIMEOUT_MS } from "../../src/lib/backend";

export async function logout(): Promise<void> {
  const store = await cookies();
  const session = store.get("zeydem_admin")?.value;
  if (session) {
    await endSession(session);
  }

  // Without the same path the browser keeps the cookie
  store.delete({ name: "zeydem_admin", path: "/yonetim" });
  redirect("/yonetim/giris");
}

// Never throws: the producer is logged out of the browser whatever the backend says
async function endSession(session: string): Promise<void> {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/admin/logout`, {
      method: "POST",
      headers: { Cookie: `JSESSIONID=${session}` },
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    // 401 means the session had already ended
    if (response.status !== 204 && response.status !== 401) {
      console.error("POST /admin/logout answered", response.status);
    }
  } catch (error) {
    console.error("POST /admin/logout failed", error);
  }
}
