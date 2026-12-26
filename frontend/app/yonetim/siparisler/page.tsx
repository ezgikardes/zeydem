import { cookies } from "next/headers";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";

export default async function OrdersPage() {
  const session = (await cookies()).get("zeydem_admin")?.value;
  await fetch(`${process.env.BACKEND_URL}/admin/me`, {
    headers: { Cookie: `JSESSIONID=${session}` },
    // The answer depends on who asks, so Next.js must never keep it
    cache: "no-store",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });
  return null;
}
