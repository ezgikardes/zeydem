// One order as GET /admin/orders sends it.
export type AdminOrder = {
  number: number;
  createdAt: string;
  customerName: string;
  total: string;
  status: "PAID";
};
