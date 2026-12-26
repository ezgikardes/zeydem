"use server";

export type LoginState = { failed: boolean };

// Stub
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function login(previous: LoginState, form: FormData): Promise<LoginState> {
  return { failed: true };
}
