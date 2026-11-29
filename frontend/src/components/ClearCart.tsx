"use client";

import { useEffect } from "react";
import { useCart } from "./CartProvider";

// On the confirmation page of a paid order: the only place the cart is emptied.
// It waits for the saved cart to be read, or the read would bring the lines back.
export default function ClearCart() {
  const { loaded, clear } = useCart();

  useEffect(() => {
    if (loaded) clear();
    // clear is a new function on every render; running again after loaded changes nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  return null;
}
