import type { Page } from "@playwright/test";

// Plays iyzico's page at https://pay.test, with the buttons "Onayla" and "Reddet"
export const fakePaymentPage: (page: Page) => Promise<void> = async () => {};
