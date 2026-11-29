import { render, screen } from "@testing-library/react";
import HomePage from "./page";

// No backend in tests: fetch is replaced by a fake
const fetchMock = jest.fn();

const products = [
  { id: 1, slug: "naturel-sizma-zeytinyagi-1l", name: "Natürel Sızma Zeytinyağı", photoUrl: "/products/zeytinyagi-1l.png", price: "450.00", amount: 1, unit: "L" },
  { id: 2, slug: "naturel-sizma-zeytinyagi-5l", name: "Natürel Sızma Zeytinyağı 5 L", photoUrl: "/products/zeytinyagi-5l.png", price: "2000.00", amount: 5, unit: "L" },
  { id: 3, slug: "cig-badem-500g", name: "Çiğ Badem", photoUrl: "/products/badem-500g.jpg", price: "320.00", amount: 500, unit: "g" },
];

beforeEach(() => {
  process.env.BACKEND_URL = "http://backend.test";
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => products });
  global.fetch = fetchMock;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("/", () => {
  it("shows the hero, the products and the testimonials", async () => {
    render(await HomePage());

    expect(fetchMock).toHaveBeenCalledWith("http://backend.test/products", {
      signal: expect.any(AbortSignal),
    });
    expect(
      screen.getByRole("heading", { level: 1, name: /Doğal Zeytinyağı ve Badem/ }),
    ).toBeInTheDocument();
    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.startsWith("/urunler/"));
    expect(hrefs).toEqual(
      products.map((product) => `/urunler/${product.slug}`),
    );
    expect(
      screen.getByRole("heading", { name: "Bizi tercih edenler ne dedi?" }),
    ).toBeInTheDocument();
  });

  // The page must not become an error page because of one section.
  it.each([
    ["the backend answers 500", () => fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) })],
    ["the request fails", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
    ["the answer is not a list", () => fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ products: [] }) })],
  ])("keeps the page when %s", async (_name, arrange) => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    arrange();

    render(await HomePage());

    expect(screen.getByText("Ürünler şu an yüklenemedi.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: /Doğal Zeytinyağı ve Badem/ }),
    ).toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalled();
  });
});
