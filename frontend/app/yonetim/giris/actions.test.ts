/**
 * @jest-environment node
 */

import { login } from "./actions";

// F1–F5 of docs/features/admin/spec.md
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

const fetchMock = jest.fn();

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
});

describe("login", () => {
  it("F1: posts the username and password as JSON to the backend", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 204,
        headers: { "Set-Cookie": "JSESSIONID=abc; Path=/; HttpOnly" },
      }),
    );

    await login({ failed: false }, form("uretici", "sifre"));

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "uretici", password: "sifre" }),
      signal: expect.any(AbortSignal),
    });
  });
});
