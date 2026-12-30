import { act, fireEvent, render, screen } from "@testing-library/react";
import AdminHeader from "./AdminHeader";
import { logout } from "../../app/yonetim/actions";

// F28, F29, F36 and F37 of docs/features/admin/spec.md; the real logout runs on the server
jest.mock("../../app/yonetim/actions", () => ({ logout: jest.fn() }));
const logoutMock = logout as jest.MockedFunction<typeof logout>;

beforeEach(() => {
  logoutMock.mockReset();
});

describe("AdminHeader", () => {
  it('F28: calls logout once when "Çıkış yap" is pressed', async () => {
    render(<AdminHeader username="uretici" />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Çıkış yap" }));
    });

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('F29: has no "Çıkış yap" button without a username', () => {
    render(<AdminHeader />);

    expect(screen.queryByRole("button", { name: "Çıkış yap" })).not.toBeInTheDocument();
  });

  it('F36: links "Siparişler" to the orders page', () => {
    render(<AdminHeader username="uretici" />);

    expect(screen.getByRole("link", { name: "Siparişler" })).toHaveAttribute(
      "href",
      "/yonetim/siparisler",
    );
  });

  it('F37: has no "Siparişler" link without a username', () => {
    render(<AdminHeader />);

    expect(screen.queryByRole("link", { name: "Siparişler" })).not.toBeInTheDocument();
  });
});
