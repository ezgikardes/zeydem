// One order as GET /admin/orders sends it.
export type AdminOrder = {
  number: number;
  createdAt: string;
  customerName: string;
  total: string;
  status: "PAID";
};

// What the producer reads for a status, in the list and on the order's page.
export const statusNames: Record<AdminOrder["status"], string> = { PAID: "Ödendi" };

// One order as GET /admin/orders/{number} sends it.
export type AdminOrderDetail = {
  number: number;
  createdAt: string;
  status: "PAID";
  customerName: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  lines: {
    name: string;
    amount: number;
    unit: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  total: string;
};
