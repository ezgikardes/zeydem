import { BACKEND_TIMEOUT_MS } from "../../../../src/lib/backend";

// iyzico sends the customer back here with a form POST carrying the token. What the form says is
// not trusted: the backend asks iyzico itself, and only its PAID opens the confirmation page.
export async function POST(request: Request): Promise<Response> {
  // 303: the browser follows it with a GET, so a reload does not post the form again
  const goTo = (path: string) => Response.redirect(new URL(path, request.url), 303);
  const failed = "/odeme?odeme=basarisiz";

  try {
    const form = await request.formData();
    const token = String(form.get("token") ?? "");
    const response = await fetch(`${process.env.BACKEND_URL}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Backend answered ${response.status} for POST /payments`);
      return goTo(failed);
    }
    const payment: { id: string; status: string } = await response.json();
    if (payment.status !== "PAID") {
      return goTo(failed);
    }
    return goTo(`/siparis/${encodeURIComponent(payment.id)}?yeni=1`);
  } catch (error) {
    // No connection, or the time limit ran out
    console.error("POST /payments failed", error);
    return goTo(failed);
  }
}
