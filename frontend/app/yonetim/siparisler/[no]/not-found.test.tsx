import { render, screen } from "@testing-library/react";
import OrderNotFound from "./not-found";

// F47 of docs/features/admin/spec.md
describe("order not found", () => {
  it('F47: says "Sipariş bulunamadı" and links back to the list', () => {
    render(<OrderNotFound />);

    expect(screen.getByRole("heading", { name: "Sipariş bulunamadı" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← Siparişler" })).toHaveAttribute(
      "href",
      "/yonetim/siparisler",
    );
  });
});
