import { render, screen } from "@testing-library/react";
import AlmondPage from "./page";

describe("AlmondPage", () => {
  it("shows the title and the placeholder sentence", () => {
    render(<AlmondPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Badem" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Çiğ bademimiz yakında burada; şimdilik tüm ürünlerimize göz atabilirsiniz.",
      ),
    ).toBeInTheDocument();
  });

  it("links to the product list", () => {
    render(<AlmondPage />);
    expect(screen.getByRole("link", { name: "Ürünleri gör" })).toHaveAttribute(
      "href",
      "/urunler",
    );
  });
});
