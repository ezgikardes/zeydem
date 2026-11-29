import { render, screen, waitFor, within } from "@testing-library/react";
import OrderPage from "./page";
import CartProvider from "../../../../src/components/CartProvider";
import { CART_KEY } from "../../../../src/lib/cartStorage";

// notFound() stops the page in Next.js by throwing; the fake throws too
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

// No backend in tests: fetch is replaced by a fake
const fetchMock = jest.fn();

const id = "3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34";
const params = Promise.resolve({ id });
// A normal visit: a shared link or a reload
const searchParams = Promise.resolve({});

// GET /orders/{id} as the contract sends it: no customer details
const order = {
  id,
  number: 1001,
  status: "PAID",
  lines: [
    { name: "Natürel Sızma Zeytinyağı", amount: 1, unit: "L", quantity: 2,
      unitPrice: "450.00", lineTotal: "900.00" },
    { name: "Çiğ Badem", amount: 500, unit: "g", quantity: 1,
      unitPrice: "320.00", lineTotal: "320.00" },
  ],
  total: "1220.00",
};

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("/siparis/[id]", () => {
  it("asks the backend for the order in the address and shows it", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => order });

    render(await OrderPage({ params, searchParams }));

    expect(fetchMock).toHaveBeenCalledWith(`http://backend.test/orders/${id}`, {
      signal: expect.any(AbortSignal),
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "Siparişiniz alındı" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sipariş no: 1001")).toBeInTheDocument();

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("Natürel Sızma Zeytinyağı 1 L × 2")).toBeInTheDocument();
    expect(within(items[0]).getByText("900,00 TL")).toBeInTheDocument();
    expect(within(items[1]).getByText("Çiğ Badem 500 g × 1")).toBeInTheDocument();
    // The server's total, not one worked out on the page
    expect(screen.getByText("Toplam")).toBeInTheDocument();
    expect(screen.getByText("1.220,00 TL")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Ana sayfaya dön" })).toHaveAttribute("href", "/");
  });

  // Not paid yet: it must not say "Siparişiniz alındı"
  it("is not found while the order is still PENDING", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ...order, status: "PENDING" }),
    });

    await expect(OrderPage({ params, searchParams })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // ?yeni=1: the customer has just come back from iyzico with a paid order
  it("empties the cart when the customer has just paid", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => order });
    localStorage.setItem(CART_KEY, JSON.stringify([
      { id: 1, slug: "naturel-sizma-zeytinyagi-1l", name: "Natürel Sızma Zeytinyağı",
        photoUrl: "/products/zeytinyagi-1l.png", price: "450.00", amount: 1, unit: "L",
        quantity: 2 },
    ]));

    render(await OrderPage({ params, searchParams: Promise.resolve({ yeni: "1" }) }), {
      wrapper: CartProvider,
    });

    await waitFor(() => expect(JSON.parse(localStorage.getItem(CART_KEY) ?? "null")).toEqual([]));
  });

  it("is not found when the backend has no such order", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });

    await expect(OrderPage({ params, searchParams })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // Any other failure goes to the error page, as on the product page
  it("throws when the backend answers 500", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });

    await expect(OrderPage({ params, searchParams })).rejects.toThrow("500");
  });
});
