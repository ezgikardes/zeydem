import { render, screen } from "@testing-library/react";
import { cookies } from "next/headers";
import OrdersPage from "./page";

// F8–F9 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));

const fetchMock = jest.fn();

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ username: "uretici" }) });
  global.fetch = fetchMock;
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
});
