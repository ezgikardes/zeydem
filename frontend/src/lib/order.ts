// One order as GET /admin/orders sends it.
export type AdminOrder = {
  number: number;
  createdAt: string;
  customerName: string;
  total: string;
  status: "PAID";
};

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
