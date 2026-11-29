import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import CheckoutContents from "./CheckoutContents";
import CartProvider from "./CartProvider";
import type { CartLine } from "../lib/cart";
import { CART_KEY } from "../lib/cartStorage";
import { placeOrder } from "../../app/(magaza)/odeme/actions";

// The Server Action is replaced by a test double: no backend, and each test says what it answers
jest.mock("../../app/(magaza)/odeme/actions", () => ({ placeOrder: jest.fn() }));
const placeOrderMock = placeOrder as jest.MockedFunction<typeof placeOrder>;

// The router is Next.js's; the test only needs to see where it was sent
const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));

// The three-line cart of ZEY-20, so the totals can be compared with the cart page
const threeLines: CartLine[] = [
  {
    id: 1,
    slug: "naturel-sizma-zeytinyagi-1l",
    name: "Natürel Sızma Zeytinyağı",
    photoUrl: "/products/zeytinyagi-1l.png",
    price: "450.00",
    amount: 1,
    unit: "L",
    quantity: 1,
  },
  {
    id: 2,
    slug: "naturel-sizma-zeytinyagi-5l",
    name: "Natürel Sızma Zeytinyağı",
    photoUrl: "/products/zeytinyagi-5l.png",
    price: "1950.00",
    amount: 5,
    unit: "L",
    quantity: 1,
  },
  {
    id: 3,
    slug: "cig-badem-500g",
    name: "Çiğ Badem",
    photoUrl: "/products/badem-500g.jpg",
    price: "320.00",
    amount: 500,
    unit: "g",
    quantity: 2,
  },
];

// Each label of the delivery form, with something a customer would type into it
const fields: [string, string][] = [
  ["Ad soyad", "Ayşe Yılmaz"],
  ["Telefon", "0532 123 45 67"],
  ["E-posta", "ayse@ornek.com"],
  ["İl", "Manisa"],
  ["İlçe", "Akhisar"],
  ["Açık adres", "Zeytinli Mah. 12. Sok. No: 4"],
];

// Saves the cart a visitor added, then opens the page
function renderCheckout(lines: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
  render(
    <CartProvider>
      <CheckoutContents />
    </CartProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  placeOrderMock.mockReset();
  mockPush.mockReset();
});

// Types a value into every field; "changes" replaces some of them
function fillFields(changes: Record<string, string> = {}) {
  for (const [label, typed] of fields) {
    fireEvent.change(screen.getByLabelText(label), {
      target: { value: changes[label] ?? typed },
    });
  }
}

function pressComplete() {
  fireEvent.click(screen.getByRole("button", { name: "Siparişi tamamla" }));
}

function savedCart(): CartLine[] {
  return JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
}

describe("the checkout page", () => {
  it("shows the heading, both sections and the six fields", () => {
    renderCheckout(threeLines);

    expect(
      screen.getByRole("heading", { level: 1, name: "Siparişi tamamla" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Teslimat bilgileri" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sipariş özeti" }),
    ).toBeInTheDocument();
    for (const [label] of fields) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it.each(fields)("keeps what the customer types into %s", (label, typed) => {
    renderCheckout(threeLines);

    fireEvent.change(screen.getByLabelText(label), {
      target: { value: typed },
    });

    expect(screen.getByLabelText(label)).toHaveValue(typed);
  });

  it("lists every line with its quantity and total, and the order total", () => {
    renderCheckout(threeLines);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    // In the cart's order: the almonds are the third line
    const almonds = within(items[2]);
    expect(almonds.getByText("Çiğ Badem 500 g × 2")).toBeInTheDocument();
    expect(almonds.getByText("640,00 TL")).toBeInTheDocument();
    expect(screen.getByText("Toplam")).toBeInTheDocument();
    expect(screen.getByText("3.040,00 TL")).toBeInTheDocument();
  });

  it("shows the empty cart message and no form when the cart is empty", () => {
    renderCheckout([]);

    expect(screen.getByText("Sepetiniz boş")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sepete dön" })).toHaveAttribute(
      "href",
      "/sepet",
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

// ZEY-24: a field shows its message once the customer has left it
describe("the field errors", () => {
  it("asks for the name when it is left empty", () => {
    renderCheckout(threeLines);

    const name = screen.getByLabelText("Ad soyad");
    fireEvent.blur(name);

    expect(screen.getByText("Ad soyad gerekli.")).toBeInTheDocument();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Ad soyad gerekli.");
  });

  // Typing is not leaving: no message while the customer is still in the field
  it("shows nothing while the customer is still typing", () => {
    renderCheckout(threeLines);

    fireEvent.change(screen.getByLabelText("Telefon"), {
      target: { value: "0532 12" },
    });

    expect(
      screen.queryByText("Telefon numarası 05xx xxx xx xx biçiminde olmalı."),
    ).not.toBeInTheDocument();
  });

  it("shows the phone message on leaving, and drops it once the number is right", () => {
    renderCheckout(threeLines);

    const phone = screen.getByLabelText("Telefon");
    fireEvent.change(phone, { target: { value: "0532 12" } });
    fireEvent.blur(phone);

    expect(
      screen.getByText("Telefon numarası 05xx xxx xx xx biçiminde olmalı."),
    ).toBeInTheDocument();

    fireEvent.change(phone, { target: { value: "0532 123 45 67" } });

    expect(
      screen.queryByText("Telefon numarası 05xx xxx xx xx biçiminde olmalı."),
    ).not.toBeInTheDocument();
    expect(phone).not.toHaveAttribute("aria-invalid");
  });

  it("finds a half-typed email on leaving", () => {
    renderCheckout(threeLines);

    const email = screen.getByLabelText("E-posta");
    fireEvent.change(email, { target: { value: "ayse@ornek" } });
    fireEvent.blur(email);

    expect(
      screen.getByText("E-posta adresi eksik görünüyor."),
    ).toBeInTheDocument();
  });
});

// ZEY-25: the button that sends the order
describe("the complete button", () => {
  it("shows every message, focuses the name and sends nothing when the fields are empty", () => {
    renderCheckout(threeLines);

    pressComplete();

    for (const message of [
      "Ad soyad gerekli.",
      "Telefon numarası gerekli.",
      "E-posta gerekli.",
      "İl gerekli.",
      "İlçe gerekli.",
      "Açık adres gerekli.",
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(screen.getByLabelText("Ad soyad")).toHaveFocus();
    expect(placeOrderMock).not.toHaveBeenCalled();
  });

  it("focuses the first wrong field, here the phone", () => {
    renderCheckout(threeLines);
    fillFields({ Telefon: "0212 123 45 67" });

    pressComplete();

    expect(screen.getByLabelText("Telefon")).toHaveFocus();
    expect(placeOrderMock).not.toHaveBeenCalled();
  });

  it("sends the details and only id and quantity of each line, and waits disabled", async () => {
    // Never answers, so the test can look at the button while it waits
    placeOrderMock.mockReturnValue(new Promise(() => {}));
    renderCheckout(threeLines);
    fillFields();

    pressComplete();

    expect(placeOrderMock).toHaveBeenCalledWith(
      {
        name: "Ayşe Yılmaz",
        phone: "0532 123 45 67",
        email: "ayse@ornek.com",
        city: "Manisa",
        district: "Akhisar",
        address: "Zeytinli Mah. 12. Sok. No: 4",
      },
      [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
        { productId: 3, quantity: 2 },
      ],
    );
    const button = await screen.findByRole("button", { name: "Gönderiliyor…" });
    expect(button).toBeDisabled();

    // A second press sends nothing more
    fireEvent.click(button);
    expect(placeOrderMock).toHaveBeenCalledTimes(1);
  });

  it("empties the cart and goes to the confirmation page when the order is placed", async () => {
    placeOrderMock.mockResolvedValue({ ok: true, id: "3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34" });
    renderCheckout(threeLines);
    fillFields();

    pressComplete();

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/siparis/3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34"),
    );
    expect(savedCart()).toEqual([]);
  });

  it("shows the message and keeps the cart and the fields when the order fails", async () => {
    placeOrderMock.mockResolvedValue({ ok: false });
    renderCheckout(threeLines);
    fillFields();

    await act(async () => pressComplete());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Siparişiniz alınamadı. Lütfen biraz sonra tekrar deneyin.",
    );
    expect(screen.getByRole("button", { name: "Siparişi tamamla" })).toBeEnabled();
    expect(savedCart()).toHaveLength(3);
    for (const [label, typed] of fields) {
      expect(screen.getByLabelText(label)).toHaveValue(typed);
    }
    expect(mockPush).not.toHaveBeenCalled();
  });
});
