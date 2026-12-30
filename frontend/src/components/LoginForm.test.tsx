import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import LoginForm from "./LoginForm";
import { login, type LoginState } from "../../app/yonetim/giris/actions";

// F17–F21 of docs/features/admin/spec.md; the real login runs on the server
jest.mock("../../app/yonetim/giris/actions", () => ({ login: jest.fn() }));
const loginMock = login as jest.MockedFunction<typeof login>;

const wrong: LoginState = { error: "credentials", username: "uretici" };

beforeEach(() => {
  loginMock.mockReset();
});

function submit() {
  fireEvent.change(screen.getByLabelText("Kullanıcı adı"), { target: { value: "uretici" } });
  fireEvent.change(screen.getByLabelText("Şifre"), { target: { value: "sifre" } });
  fireEvent.click(screen.getByRole("button", { name: "Giriş yap" }));
}

describe("LoginForm", () => {
  it("F17: shows no message before anything is sent", () => {
    render(<LoginForm />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("F18: says the username or password is wrong", async () => {
    loginMock.mockResolvedValue(wrong);
    render(<LoginForm />);

    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Kullanıcı adı ya da şifre yanlış.");
  });

  it("F19: says logging in is not possible right now", async () => {
    loginMock.mockResolvedValue({ error: "unavailable", username: "uretici" });
    render(<LoginForm />);

    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Şu an giriş yapılamıyor, biraz sonra tekrar deneyin.",
    );
  });

  it("F20: keeps the username and empties the password after a wrong login", async () => {
    loginMock.mockResolvedValue(wrong);
    render(<LoginForm />);

    await act(async () => submit());

    expect(loginMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Kullanıcı adı")).toHaveValue("uretici");
    expect(screen.getByLabelText("Şifre")).toHaveValue("");
  });

  it("F21: takes the message away while the form is being sent again", async () => {
    let answer: (state: LoginState) => void = () => {};
    const unanswered = new Promise<LoginState>((resolve) => {
      answer = resolve;
    });
    loginMock.mockResolvedValueOnce(wrong).mockReturnValueOnce(unanswered);
    render(<LoginForm />);
    submit();
    await screen.findByRole("alert");

    submit();

    try {
      await waitFor(() => expect(loginMock).toHaveBeenCalledTimes(2));
      expect(screen.getByRole("button", { name: "Giriş yap" })).toBeDisabled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    } finally {
      // React holds later updates back while an action is unfinished
      await act(async () => answer(wrong));
    }
  });
});
