// Skeleton so the test compiles; ZEY-25 fills it in.
type Props = { params: Promise<{ id: string }> };

export default async function OrderPage({ params }: Props) {
  throw new Error(`The confirmation page is not written yet: ${(await params).id}`);
}
