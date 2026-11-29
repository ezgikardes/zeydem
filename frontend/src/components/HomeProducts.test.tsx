import { render, screen } from "@testing-library/react";
import HomeProducts from "./HomeProducts";

describe("HomeProducts", () => {
  it("shows a card for each product under the heading", () => {
    render(
      <HomeProducts
        products={[
          { id: 3, slug: "cig-badem-500g", name: "Çiğ Badem", photoUrl: "/products/badem-500g.jpg", price: "320.00", amount: 500, unit: "g" },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Ürünlerimiz" })).toBeInTheDocument();
    expect(screen.getByText("Çiğ Badem")).toBeInTheDocument();
  });

  it("says the products could not load and links to /urunler when given null", () => {
    render(<HomeProducts products={null} />);

    expect(screen.getByText("Ürünler şu an yüklenemedi.")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/urunler");
  });
});
