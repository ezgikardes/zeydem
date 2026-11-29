import { render, screen } from "@testing-library/react";
import Hero from "./Hero";

describe("Hero", () => {
  it("takes Hemen al to the product list", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Hemen al" })).toHaveAttribute("href", "/urunler");
  });

  it("says olive oil and almonds", () => {
    render(<Hero />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Doğal Zeytinyağı ve Badem. Doğrudan Çiftliğimizden.",
    );
  });

  it("takes Daha fazla bilgi to the olive oil page", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Daha fazla bilgi" })).toHaveAttribute(
      "href",
      "/zeytinyagi",
    );
  });
});
