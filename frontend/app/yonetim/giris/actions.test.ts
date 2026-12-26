/**
 * @jest-environment node
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { login } from "./actions";

// F1–F5 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

const fetchMock = jest.fn();
const setCookie = jest.fn();

function form(username: string, password: string) {
  const data = new FormData();
  data.set("username", username);
  data.set("password", password);
  return data;
}

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  global.fetch = fetchMock;
  setCookie.mockReset();
  (redirect as unknown as jest.Mock).mockReset();
  // In Next.js 15 cookies() answers a promise
  (cookies as jest.Mock).mockResolvedValue({ set: setCookie });
});

function backendAccepts() {
  fetchMock.mockResolvedValue(
    new Response(null, {
      status: 204,
      headers: { "Set-Cookie": "JSESSIONID=abc; Path=/; HttpOnly" },
    }),
  );
}

describe("login", () => {
  it("F1: posts the username and password as JSON to the backend", async () => {
    backendAccepts();

    await login({ failed: false }, form("uretici", "sifre"));

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "uretici", password: "sifre" }),
      signal: expect.any(AbortSignal),
    });
  });

  it("F2: keeps the session id in its own HttpOnly cookie under /yonetim", async () => {
    backendAccepts();

    await login({ failed: false }, form("uretici", "sifre"));

    expect(setCookie).toHaveBeenCalledWith("zeydem_admin", "abc", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/yonetim",
    });
  });

  it("F3: sends the producer to the orders page", async () => {
    backendAccepts();

    await login({ failed: false }, form("uretici", "sifre"));

    expect(redirect).toHaveBeenCalledWith("/yonetim/siparisler");
  });

  it("F4: on 401 sets no cookie, does not redirect and answers failed", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    const state = await login({ failed: false }, form("uretici", "yanlis"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(state).toEqual({ failed: true });
  });

  it("F5: when the backend cannot be reached, answers failed and logs no password", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const state = await login({ failed: false }, form("uretici", "sifre"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(state).toEqual({ failed: true });
    expect(JSON.stringify(log.mock.calls)).not.toContain("sifre");
    log.mockRestore();
  });
});
