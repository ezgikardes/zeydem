"use server";

import type { DeliveryDetails } from "../../../src/lib/delivery";

// Skeleton so the test compiles; ZEY-25 fills it in.
export async function placeOrder(
  details: DeliveryDetails,
  lines: { productId: number; quantity: number }[],
): Promise<{ ok: true; id: string } | { ok: false }> {
  throw new Error("placeOrder is not written yet");
}
