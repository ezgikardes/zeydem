/**
 * @jest-environment node
 */

import { POST } from "./route";

// No backend in tests: fetch is replaced by a fake
const fetchMock = jest.fn();

const id = "3f1c2a9e-8b4d-4e6f-9a7b-2c5d8e1f0a34";

// What iyzico's page sends: a form POST with the token
function callback(token: string) {
  return new Request("http://localhost:3000/odeme/sonuc", {
    method: "POST",
    body: new URLSearchParams({ token }),
  });
}

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("POST /odeme/sonuc", () => {
  it("asks the backend to confirm the token and opens the paid order", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id, status: "PAID" }),
    });

    const response = await POST(callback("abc"));

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "abc" }),
      signal: expect.any(AbortSignal),
    });
    // 303: the browser follows it with a GET, not a second POST
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(
      `http://localhost:3000/siparis/${id}?yeni=1`,
    );
  });

  it("goes back to the checkout when the card was refused", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id, status: "PENDING" }),
    });

    const response = await POST(callback("abc"));

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(
      "http://localhost:3000/odeme?odeme=basarisiz",
    );
  });

  it.each([400, 500])(
    "goes back to the checkout when the backend answers %i",
    async (status) => {
      fetchMock.mockResolvedValue({
        ok: false,
        status,
        json: async () => ({ status }),
      });

      const response = await POST(callback("abc"));

      expect(response.headers.get("Location")).toBe(
        "http://localhost:3000/odeme?odeme=basarisiz",
      );
    },
  );

  it("goes back to the checkout when the backend cannot be reached", async () => {
    fetchMock.mockRejectedValue(new Error("fetch failed"));

    const response = await POST(callback("abc"));

    expect(response.headers.get("Location")).toBe(
      "http://localhost:3000/odeme?odeme=basarisiz",
    );
  });
});
