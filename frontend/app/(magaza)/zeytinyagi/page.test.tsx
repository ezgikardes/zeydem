import { render, screen } from "@testing-library/react";
import OliveOilPage from "./page";

describe("OliveOilPage", () => {
  it("shows both olive oil sections", () => {
    render(<OliveOilPage />);
    expect(
      screen.getByRole("heading", { name: "Neden Zeydem natürel sızma zeytinyağı?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /İyi zeytinyağı.*neden önemli\?/ }),
    ).toBeInTheDocument();
  });

  it("links to the product list", () => {
    render(<OliveOilPage />);
    expect(screen.getByRole("link", { name: "Zeytinyağlarımızı gör" })).toHaveAttribute(
      "href",
      "/urunler",
    );
  });
});
