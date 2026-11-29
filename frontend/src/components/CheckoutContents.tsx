"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { placeOrder } from "../../app/(magaza)/odeme/actions";
import { deliveryErrors, EMPTY_DELIVERY, type DeliveryDetails } from "../lib/delivery";
import { useCart } from "./CartProvider";
import DeliveryForm from "./DeliveryForm";
import OrderSummary from "./OrderSummary";
import styles from "./CheckoutContents.module.css";

type FieldName = keyof DeliveryDetails;

// The form's order: the first wrong field in it gets the focus
const FIELD_ORDER: FieldName[] = ["name", "phone", "email", "city", "district", "address"];

const FORM_ID = "delivery-form";

// Skeleton prop so the ZEY-41 tests compile; used in the feat commit
export default function CheckoutContents({ paymentFailed = false }: { paymentFailed?: boolean }) {
  void paymentFailed;
  const { lines, loaded, clear } = useCart();
  // Kept in memory only: personal details are never saved in the browser
  const [details, setDetails] = useState<DeliveryDetails>(EMPTY_DELIVERY);
  const [left, setLeft] = useState<Set<FieldName>>(new Set());
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  function leave(field: FieldName) {
    setLeft((fields) => new Set(fields).add(field));
  }

  async function complete(event: FormEvent<HTMLFormElement>) {
    // The browser would reload the page; the order goes through placeOrder instead
    event.preventDefault();
    if (sending) return;

    const errors = deliveryErrors(details);
    const firstWrong = FIELD_ORDER.find((field) => errors[field]);
    if (firstWrong) {
      // Pressing counts as leaving every field, so every message shows
      setLeft(new Set(FIELD_ORDER));
      document.getElementById(`delivery-${firstWrong}`)?.focus();
      return;
    }

    setSending(true);
    setFailed(false);
    // Only id and quantity: the backend reads the price itself
    const answer = await placeOrder(
      details,
      lines.map((line) => ({ productId: line.id, quantity: line.quantity })),
    ).catch(() => ({ ok: false }) as const);

    if (answer.ok) {
      // Skeleton: the feat commit sends the customer to iyzico's page
      void clear;
    } else {
      setFailed(true);
      setSending(false);
    }
  }

  return (
    <>
      <h1 className={styles.title}>Siparişi tamamla</h1>
      {/* Nothing until the saved cart is read */}
      {loaded && lines.length === 0 && (
        <div className={styles.empty}>
          <p className={styles.emptyText}>Sepetiniz boş</p>
          <Link
            className={styles.back}
            href="/sepet">
            Sepete dön
          </Link>
        </div>
      )}
      {loaded && lines.length > 0 && (
        <div className={styles.layout}>
          <DeliveryForm
            id={FORM_ID}
            details={details}
            onChange={setDetails}
            left={left}
            onLeave={leave}
            onSubmit={complete}
          />
          <div>
            <OrderSummary lines={lines} />
            {/* form= ties the button to the delivery form, though it sits under the summary */}
            <button
              type="submit"
              form={FORM_ID}
              className={styles.complete}
              disabled={sending}>
              {sending ? "Gönderiliyor…" : "Siparişi tamamla"}
            </button>
            {failed && (
              <p
                role="alert"
                className={styles.alert}>
                Siparişiniz alınamadı. Lütfen biraz sonra tekrar deneyin.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
