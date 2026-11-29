import { render, screen, within } from "@testing-library/react";
import CartProvider from "./CartProvider";
import SiteHeader from "./SiteHeader";

beforeEach(() => {
  localStorage.clear();
});

// The shop pages' header shows the same logo as the home page
describe("SiteHeader", () => {
  it("shows the logo as the link to the home page", () => {
    render(<SiteHeader />, { wrapper: CartProvider });

    const home = screen.getByRole("link", { name: "Zeydem" });
    expect(home).toHaveAttribute("href", "/");
    // An image, not the name as text
    expect(within(home).getByRole("img", { name: "Zeydem" })).toBeInTheDocument();
  });

  it("links to Zeytinyağı and Badem", () => {
    render(<SiteHeader />, { wrapper: CartProvider });

    expect(screen.getByRole("link", { name: "Ürünler" })).toHaveAttribute("href", "/urunler");
    expect(screen.getByRole("link", { name: "Zeytinyağı" })).toHaveAttribute("href", "/zeytinyagi");
    expect(screen.getByRole("link", { name: "Badem" })).toHaveAttribute("href", "/badem");
  });
});
