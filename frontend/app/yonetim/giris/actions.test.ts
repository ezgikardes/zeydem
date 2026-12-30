/**
 * @jest-environment node
 */

import { inspect } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { login } from "./actions";

// F1–F5 and F14–F16 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

const fetchMock = jest.fn();
const setCookie = jest.fn();
let log: jest.SpyInstance;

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
  log = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
});

// JSON.stringify turns an Error into {}, which would hide a password inside it
function logged() {
  return inspect(log.mock.calls, { depth: Infinity });
}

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

    await login({}, form("uretici", "sifre"));

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "uretici", password: "sifre" }),
      signal: expect.any(AbortSignal),
    });
  });

  it("F2: keeps the session id in its own HttpOnly cookie under /yonetim", async () => {
    backendAccepts();

    await login({}, form("uretici", "sifre"));

    expect(setCookie).toHaveBeenCalledWith("zeydem_admin", "abc", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/yonetim",
    });
  });

  it("F3: sends the producer to the orders page", async () => {
    backendAccepts();

    await login({}, form("uretici", "sifre"));

    expect(redirect).toHaveBeenCalledWith("/yonetim/siparisler");
  });

  it("F4: on 401 sets no cookie, does not redirect or log and answers credentials", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    const state = await login({}, form("uretici", "yanlis"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(state).toEqual({ error: "credentials", username: "uretici" });
  });

  it("F5: when the backend cannot be reached, answers unavailable and logs no password", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const state = await login({}, form("uretici", "sifre"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(state).toEqual({ error: "unavailable", username: "uretici" });
    expect(logged()).not.toContain("sifre");
  });

  it("F14: on 400 sets no cookie, does not redirect or log and answers credentials", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));

    const state = await login({}, form("uretici", " "));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(state).toEqual({ error: "credentials", username: "uretici" });
  });

  it("F15: on 500 answers unavailable and logs the status without the password", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    const state = await login({}, form("uretici", "sifre"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(state).toEqual({ error: "unavailable", username: "uretici" });
    expect(logged()).toContain("500");
    expect(logged()).not.toContain("sifre");
  });

  it("F16: on 204 without a JSESSIONID sets no cookie, answers unavailable and logs the status", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const state = await login({}, form("uretici", "sifre"));

    expect(setCookie).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    expect(state).toEqual({ error: "unavailable", username: "uretici" });
    expect(logged()).toContain("204");
  });
});
