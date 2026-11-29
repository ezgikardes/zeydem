"use server";
// "use server": the browser calls this function, but it runs on the Next.js server, so
// BACKEND_URL and the backend's answer never reach the browser.

import type { DeliveryDetails } from "../../../src/lib/delivery";
import { BACKEND_TIMEOUT_MS } from "../../../src/lib/backend";

export async function placeOrder(
  details: DeliveryDetails,
  lines: { productId: number; quantity: number }[],
): Promise<{ ok: true; paymentPageUrl: string } | { ok: false }> {
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer: details, lines }),
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (response.status !== 201) {
      // Logged here, on the server; the browser learns only that it failed
      console.error(`Backend answered ${response.status} for POST /orders`);
      return { ok: false };
    }
    // The order is saved PENDING; the customer pays on iyzico's page
    const order: { paymentPageUrl: string } = await response.json();
    return { ok: true, paymentPageUrl: order.paymentPageUrl };
  } catch (error) {
    // No connection, or the time limit ran out
    console.error("POST /orders failed", error);
    return { ok: false };
  }
}
