import { render, screen } from "@testing-library/react";
import Hero from "./Hero";

describe("Hero", () => {
  // Only where the buttons go; the title is checked by the home page test
  it("takes Hemen al to the product list", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Hemen al" })).toHaveAttribute("href", "/urunler");
  });

  it("takes Daha fazla bilgi to the olive oil page", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Daha fazla bilgi" })).toHaveAttribute(
      "href",
      "/zeytinyagi",
    );
  });
});
