/**
 * @jest-environment node
 */

import { inspect } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logout } from "./actions";

// F22–F27 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

const fetchMock = jest.fn();
const deleteCookie = jest.fn();
let log: jest.SpyInstance;

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  global.fetch = fetchMock;
  deleteCookie.mockReset();
  // Like the real redirect, the mock throws, so a catch around it would be noticed
  (redirect as unknown as jest.Mock).mockReset();
  (redirect as unknown as jest.Mock).mockImplementation((path: string) => {
    throw new Error(`redirect to ${path}`);
  });
  // The cookie login set: zeydem_admin=abc
  (cookies as jest.Mock).mockResolvedValue({
    get: (name: string) => (name === "zeydem_admin" ? { name, value: "abc" } : undefined),
    delete: deleteCookie,
  });
  log = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  log.mockRestore();
});

// JSON.stringify turns an Error into {}, which would hide a session id inside it
function logged() {
  return inspect(log.mock.calls, { depth: Infinity });
}

async function expectLoggedOut() {
  await expect(logout()).rejects.toThrow("redirect to /yonetim/giris");

  expect(deleteCookie).toHaveBeenCalledWith({ name: "zeydem_admin", path: "/yonetim" });
  expect(redirect).toHaveBeenCalledWith("/yonetim/giris");
}

describe("logout", () => {
  it("F22: posts to the backend with the session id from the cookie", async () => {
    // The redirect's throw is F23's subject
    await logout().catch(() => {});

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/logout", {
      method: "POST",
      headers: { Cookie: "JSESSIONID=abc" },
      signal: expect.any(AbortSignal),
    });
  });

  it("F23: on 204 deletes the cookie under /yonetim, redirects to the login page and logs nothing", async () => {
    await expectLoggedOut();

    expect(log).not.toHaveBeenCalled();
  });

  it("F24: on 401 deletes the cookie, redirects to the login page and logs nothing", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await expectLoggedOut();

    expect(log).not.toHaveBeenCalled();
  });

  it("F25: on 500 still logs out and logs the status without the session id", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    await expectLoggedOut();

    expect(logged()).toContain("500");
    expect(logged()).not.toContain("abc");
  });

  it("F26: without the cookie, redirects to the login page without asking the backend", async () => {
    (cookies as jest.Mock).mockResolvedValue({ get: () => undefined, delete: deleteCookie });

    await expect(logout()).rejects.toThrow("redirect to /yonetim/giris");

    expect(redirect).toHaveBeenCalledWith("/yonetim/giris");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("F27: when the backend cannot be reached, still logs out and logs the error without the session id", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    await expectLoggedOut();

    expect(logged()).toContain("fetch failed");
    expect(logged()).not.toContain("abc");
  });
});
