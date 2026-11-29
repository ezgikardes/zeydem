import { render, screen } from "@testing-library/react";
import Hero from "./Hero";

describe("Hero", () => {
  it("takes Hemen al to the product list", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Hemen al" })).toHaveAttribute("href", "/urunler");
  });

  it("takes Daha fazla bilgi to the Neden Zeydem section", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Daha fazla bilgi" })).toHaveAttribute(
      "href",
      "#features",
    );
  });
});
