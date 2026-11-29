import { render, screen } from "@testing-library/react";
import Header from "./Header";

// The home page's header: every link goes to a real page or a section that is on the page
describe("Header", () => {
  it("takes the logo to the home page", () => {
    render(<Header />);

    expect(screen.getByRole("link", { name: "Zeydem Ana Sayfa" })).toHaveAttribute("href", "/");
  });

  it.each(["Zeytinyağı", "Satın al"])("takes %s to the product list", (name) => {
    render(<Header />);

    expect(screen.getByRole("link", { name })).toHaveAttribute("href", "/urunler");
  });

  it("takes Hakkımızda to the Neden Zeydem section", () => {
    render(<Header />);

    expect(screen.getByRole("link", { name: "Hakkımızda" })).toHaveAttribute("href", "#features");
  });

  // There is no contact section yet
  it("has no İletişim link", () => {
    render(<Header />);

    expect(screen.queryByRole("link", { name: "İletişim" })).not.toBeInTheDocument();
  });
});
