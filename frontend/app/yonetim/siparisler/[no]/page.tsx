type Props = {
  params: Promise<{ no: string }>;
};

// ZEY-33: not written yet
export default async function OrderPage({ params }: Props) {
  await params;
  return null;
}
