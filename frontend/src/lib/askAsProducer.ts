import { redirect } from "next/navigation";
import { BACKEND_TIMEOUT_MS } from "./backend";

// onNotFound is only for a request where 404 is an expected answer; elsewhere it is an error
export async function askAsProducer<T>(
  path: string,
  session: string,
  onNotFound?: () => never,
): Promise<T> {
  const response = await fetch(`${process.env.BACKEND_URL}${path}`, {
    headers: { Cookie: `JSESSIONID=${session}` },
    // The answer depends on who asks, so Next.js must never keep it
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
  if (response.status === 401) {
    redirect("/yonetim/giris");
  }
  if (response.status === 404) {
    onNotFound?.();
  }
  if (!response.ok) {
    throw new Error(`Backend answered ${response.status} for ${path}`);
  }
  return response.json();
}
