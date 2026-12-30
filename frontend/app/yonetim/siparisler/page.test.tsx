import { render, screen } from "@testing-library/react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OrdersPage from "./page";

// F8–F13 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

const fetchMock = jest.fn();

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ username: "uretici" }) });
  global.fetch = fetchMock;
  // Like the real redirect, the mock throws, so the page stops there
  (redirect as unknown as jest.Mock).mockReset();
  (redirect as unknown as jest.Mock).mockImplementation((path: string) => {
    throw new Error(`redirect to ${path}`);
  });
  // The cookie login set: zeydem_admin=abc
  (cookies as jest.Mock).mockResolvedValue({
    get: (name: string) => (name === "zeydem_admin" ? { name, value: "abc" } : undefined),
  });
});

describe("/yonetim/siparisler", () => {
  it("F8: asks the backend whose session the cookie holds", async () => {
    render(await OrdersPage());

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/me", {
      headers: { Cookie: "JSESSIONID=abc" },
      cache: "no-store",
      signal: expect.any(AbortSignal),
    });
  });

  it("F9: shows the username in the header and the heading Siparişler", async () => {
    render(await OrdersPage());

    expect(screen.getByRole("banner")).toHaveTextContent("uretici");
    expect(screen.getByRole("heading", { level: 1, name: "Siparişler" })).toBeInTheDocument();
  });

  it("F10: without the cookie, redirects to the login page without asking the backend", async () => {
    (cookies as jest.Mock).mockResolvedValue({ get: () => undefined });

    await expect(OrdersPage()).rejects.toThrow("redirect to /yonetim/giris");

    expect(redirect).toHaveBeenCalledWith("/yonetim/giris");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("F11: when the backend answers 401, redirects to the login page", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ title: "Unauthorized", status: 401, instance: "/admin/me" }),
    });

    await expect(OrdersPage()).rejects.toThrow("redirect to /yonetim/giris");

    expect(redirect).toHaveBeenCalledWith("/yonetim/giris");
  });

  it("F12: when the backend answers 500, throws and does not redirect", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ title: "Internal Server Error", status: 500, instance: "/admin/me" }),
    });

    await expect(OrdersPage()).rejects.toThrow();

    expect(redirect).not.toHaveBeenCalled();
  });

  it("F13: when the backend cannot be reached, throws and does not redirect", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    await expect(OrdersPage()).rejects.toThrow("fetch failed");

    expect(redirect).not.toHaveBeenCalled();
  });
});
