import { render, screen, within } from "@testing-library/react";
import OrderDetail from "./OrderDetail";
import type { AdminOrderDetail } from "../lib/order";

// F45 and F46 of docs/features/admin/spec.md
const order: AdminOrderDetail = {
  number: 1028,
  createdAt: "2026-11-03T11:20:00Z",
  status: "PAID",
  customerName: "Ad Soyad",
  phone: "05321234567",
  city: "Manisa",
  district: "Yunusemre",
  address: "Atatürk Mah. 12. Sok. No 3",
  lines: [
    { name: "Natürel Sızma Zeytinyağı", amount: 1, unit: "L", quantity: 1,
      unitPrice: "450.00", lineTotal: "450.00" },
    { name: "Çiğ Badem", amount: 500, unit: "g", quantity: 2,
      unitPrice: "320.00", lineTotal: "640.00" },
  ],
  total: "1090.00",
};

describe("OrderDetail", () => {
  it("F45: shows the date, status, customer, each line and the total", () => {
    render(<OrderDetail order={order} />);

    expect(screen.getByText("3 Kas 2026 14:20")).toBeInTheDocument();
    expect(screen.getByText("Ödendi")).toBeInTheDocument();
    // Patterns: the sketch puts labels and line breaks around these
    expect(screen.getByText(/Ad Soyad/)).toBeInTheDocument();
    expect(screen.getByText(/0532 123 45 67/)).toBeInTheDocument();
    expect(screen.getByText(/Atatürk Mah\. 12\. Sok\. No 3/)).toBeInTheDocument();
    expect(screen.getByText(/Yunusemre \/ Manisa/)).toBeInTheDocument();

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Natürel Sızma Zeytinyağı 1 L × 1")).toBeInTheDocument();
    expect(within(items[0]).getByText("450,00 TL")).toBeInTheDocument();
    expect(within(items[1]).getByText("Çiğ Badem 500 g × 2")).toBeInTheDocument();
    expect(within(items[1]).getByText("640,00 TL")).toBeInTheDocument();
    expect(screen.getByText("Toplam")).toBeInTheDocument();
    expect(screen.getByText("1.090,00 TL")).toBeInTheDocument();
  });

  it("F46: links back to the list", () => {
    render(<OrderDetail order={order} />);

    expect(screen.getByRole("link", { name: "← Siparişler" })).toHaveAttribute(
      "href",
      "/yonetim/siparisler",
    );
  });
});
