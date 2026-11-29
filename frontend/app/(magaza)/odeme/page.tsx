import CheckoutContents from "../../../src/components/CheckoutContents";
import styles from "./page.module.css";

type Props = {
  // ?odeme=basarisiz: the callback route sent the customer back after a failed payment
  searchParams: Promise<{ odeme?: string }>;
};

export default async function CheckoutPage({ searchParams }: Props) {
  const { odeme } = await searchParams;
  return (
    <main className={styles.page}>
      <CheckoutContents paymentFailed={odeme === "basarisiz"} />
    </main>
  );
}
