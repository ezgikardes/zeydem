import { render, screen } from "@testing-library/react";
import AdminLayout from "./layout";

// next/font downloads fonts while Next.js builds
jest.mock("next/font/google", () => ({
  Fraunces: () => ({ variable: "font-display" }),
  Inter: () => ({ variable: "font-body" }),
}));

describe("admin layout", () => {
  it("F7: shows the page without the shop's header", () => {
    render(
      <AdminLayout>
        <p>Sayfanın içeriği</p>
      </AdminLayout>,
    );

    expect(screen.getByText("Sayfanın içeriği")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Sepet/ })).not.toBeInTheDocument();
  });
});
