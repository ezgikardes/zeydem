import { render, screen } from "@testing-library/react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import OrderPage from "./page";

// F38–F44 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn(), notFound: jest.fn() }));

const fetchMock = jest.fn();

const answer = (status: number, body: unknown) => ({
  ok: status === 200,
  status,
  json: async () => body,
});

const order = {
  number: 1028,
  createdAt: "2026-11-03T11:20:00Z",
  status: "PAID",
  customerName: "Ad Soyad",
  phone: "05321234567",
  city: "Manisa",
  district: "Yunusemre",
  address: "Atatürk Mah. 12. Sok. No 3",
  lines: [
    { name: "Çiğ Badem", amount: 500, unit: "g", quantity: 2,
      unitPrice: "320.00", lineTotal: "640.00" },
  ],
  total: "640.00",
};

const problem = (status: number) => answer(status, { status });

// A logged-in backend: /admin/me answers 200, the order request answers what the test gives
function backendWithOrder(orderAnswer: ReturnType<typeof answer>) {
  fetchMock.mockImplementation(async (url: string) =>
    url.endsWith("/admin/me") ? answer(200, { username: "uretici" }) : orderAnswer,
  );
}

const openPage = (no = "1028") => OrderPage({ params: Promise.resolve({ no }) });

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  backendWithOrder(answer(200, order));
  global.fetch = fetchMock;
  // Like the real ones, redirect and notFound throw, so the page stops there
  (redirect as unknown as jest.Mock).mockReset();
  (redirect as unknown as jest.Mock).mockImplementation((path: string) => {
    throw new Error(`redirect to ${path}`);
  });
  (notFound as unknown as jest.Mock).mockReset();
  (notFound as unknown as jest.Mock).mockImplementation(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  // The cookie login set: zeydem_admin=abc
  (cookies as jest.Mock).mockResolvedValue({
    get: (name: string) => (name === "zeydem_admin" ? { name, value: "abc" } : undefined),
  });
});

describe("/yonetim/siparisler/[no]", () => {
  it("F38: asks for the order with the session and shows it under the producer's header", async () => {
    render(await openPage());

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/orders/1028", {
      headers: { Cookie: "JSESSIONID=abc" },
      cache: "no-store",
      signal: expect.any(AbortSignal),
    });
    expect(screen.getByRole("heading", { level: 1, name: "Sipariş 1028" })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent("uretici");
  });

  it("F39: without the cookie, redirects to the login page without asking the backend", async () => {
    (cookies as jest.Mock).mockResolvedValue({ get: () => undefined });

    await expect(openPage()).rejects.toThrow("redirect to /yonetim/giris");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("F40: when the order request answers 401, redirects to the login page", async () => {
    backendWithOrder(problem(401));

    await expect(openPage()).rejects.toThrow("redirect to /yonetim/giris");

    expect(redirect).toHaveBeenCalledWith("/yonetim/giris");
  });

  it("F41: when the order request answers 404, calls notFound", async () => {
    backendWithOrder(problem(404));

    await expect(openPage()).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFound).toHaveBeenCalled();
  });

  it("F42: when the order request answers 500, throws without redirect or notFound", async () => {
    backendWithOrder(problem(500));

    await expect(openPage()).rejects.toThrow();

    expect(redirect).not.toHaveBeenCalled();
    expect(notFound).not.toHaveBeenCalled();
  });

  it("F43: when /admin/me answers 404, throws and does not call notFound", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith("/admin/me") ? problem(404) : answer(200, order),
    );

    await expect(openPage()).rejects.toThrow();

    expect(notFound).not.toHaveBeenCalled();
  });

  it("F44: keeps a value such as ../me inside one part of the address", async () => {
    await openPage("../me");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://backend.test/admin/orders/..%2Fme",
      expect.anything(),
    );
  });
});
