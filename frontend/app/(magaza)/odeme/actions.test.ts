import { placeOrder } from "./actions";
import type { DeliveryDetails } from "../../../src/lib/delivery";

// No backend in tests: fetch is replaced by a fake
const fetchMock = jest.fn();

const details: DeliveryDetails = {
  name: "Ayşe Yılmaz",
  phone: "0532 123 45 67",
  email: "ayse@ornek.com",
  city: "Manisa",
  district: "Yunusemre",
  address: "Atatürk Mah. 12. Sok. No 3",
};
const lines = [
  { productId: 1, quantity: 2 },
  { productId: 3, quantity: 1 },
];

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("placeOrder", () => {
  it("sends the order to the backend and answers iyzico's payment page", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        id: "3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34",
        number: 1001,
        status: "PENDING",
        paymentPageUrl: "https://sandbox-cpp.iyzipay.com?token=abc",
      }),
    });

    const answer = await placeOrder(details, lines);

    expect(answer).toEqual({ ok: true, paymentPageUrl: "https://sandbox-cpp.iyzipay.com?token=abc" });
    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: expect.any(String),
      signal: expect.any(AbortSignal),
    });
    // The body is the contract's PlaceOrderRequest: customer and lines, no price
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toEqual({ customer: details, lines });
  });

  // The browser learns only that it failed; the reason stays on the server
  it.each([400, 500])("answers { ok: false } when the backend answers %i", async (status) => {
    fetchMock.mockResolvedValue({ ok: false, status, json: async () => ({ status }) });

    expect(await placeOrder(details, lines)).toEqual({ ok: false });
  });

  it("answers { ok: false } when the backend cannot be reached or is too slow", async () => {
    fetchMock.mockRejectedValue(new Error("fetch failed"));

    expect(await placeOrder(details, lines)).toEqual({ ok: false });
  });
});
