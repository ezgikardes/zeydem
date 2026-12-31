import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import AdminHeader from "../../../../src/components/AdminHeader";
import OrderDetail from "../../../../src/components/OrderDetail";
import { askAsProducer } from "../../../../src/lib/askAsProducer";
import type { AdminOrderDetail } from "../../../../src/lib/order";

type Props = {
  params: Promise<{ no: string }>;
};

export default async function OrderPage({ params }: Props) {
  const { no } = await params;
  const session = (await cookies()).get("zeydem_admin")?.value;
  if (!session) {
    redirect("/yonetim/giris");
  }
  const producer = await askAsProducer<{ username: string }>("/admin/me", session);
  const order = await askAsProducer<AdminOrderDetail>(
    `/admin/orders/${encodeURIComponent(no)}`,
    session,
    notFound,
  );

  return (
    <>
      <AdminHeader username={producer.username} />
      <OrderDetail order={order} />
    </>
  );
}
