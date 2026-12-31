import { render, screen, within } from "@testing-library/react";
import OrderList from "./OrderList";
import type { AdminOrder } from "../lib/order";

// F33, F34 and F48 of docs/features/admin/spec.md; the second order is newer, so sorting here would fail
const orders: AdminOrder[] = [
  {
    number: 1028,
    createdAt: "2026-11-03T11:20:00Z",
    customerName: "Ad Soyad",
    total: "3040.00",
    status: "PAID",
  },
  {
    number: 1031,
    createdAt: "2026-11-05T06:05:00Z",
    customerName: "Başka Müşteri",
    total: "450.00",
    status: "PAID",
  },
];

const texts = (elements: HTMLElement[]) => elements.map((element) => element.textContent);

describe("OrderList", () => {
  it("F33: shows the five columns and one row for each order, in the given order", () => {
    render(<OrderList orders={orders} />);

    expect(texts(screen.getAllByRole("columnheader"))).toEqual([
      "Sipariş no",
      "Tarih",
      "Müşteri",
      "Toplam",
      "Durum",
    ]);
    const [, first, second, ...rest] = screen.getAllByRole("row");
    expect(texts(within(first).getAllByRole("cell"))).toEqual([
      "1028",
      "3 Kas 2026 14:20",
      "Ad Soyad",
      "3.040,00 TL",
      "Ödendi",
    ]);
    expect(within(second).getAllByRole("cell")[0]).toHaveTextContent("1031");
    expect(rest).toHaveLength(0);
  });

  it("F48: gives each row one link, to the order's page", () => {
    render(<OrderList orders={orders} />);

    const [, first, second] = screen.getAllByRole("row");
    expect(within(first).getAllByRole("link")).toHaveLength(1);
    expect(within(second).getAllByRole("link")).toHaveLength(1);
    expect(within(first).getByRole("link")).toHaveAttribute("href", "/yonetim/siparisler/1028");
  });

  it('F34: says "Henüz sipariş yok" and draws no table when there is no order', () => {
    render(<OrderList orders={[]} />);

    expect(screen.getByText("Henüz sipariş yok")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
