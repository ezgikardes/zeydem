import { render, screen } from "@testing-library/react";
import LoginPage from "./page";

// F6 of docs/features/admin/spec.md; the real login runs on the server
jest.mock("./actions", () => ({ login: jest.fn() }));

describe("login page", () => {
  it("F6: shows the admin header, the heading, the two fields and the button", () => {
    render(<LoginPage />);

    expect(screen.getByRole("banner")).toHaveTextContent("Zeydem · Yönetim");
    expect(screen.getByRole("heading", { level: 1, name: "Üretici girişi" })).toBeInTheDocument();
    expect(screen.getByLabelText("Kullanıcı adı")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Şifre")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Giriş yap" })).toBeInTheDocument();
  });
});
