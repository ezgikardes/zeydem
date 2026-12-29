import { test, type Page } from "@playwright/test";

// Plays iyzico's page at https://pay.test, with the buttons "Onayla" and "Reddet"
export async function fakePaymentPage(page: Page): Promise<void> {
  const { baseURL } = test.info().project.use;

  await page.route("https://pay.test/*", async (route) => {
    const orderId = new URL(route.request().url()).pathname.slice(1);
    // The tokens FakePaymentGateway understands: "paid:<id>" and "refused:<id>"
    await route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `
        <h1>Sahte ödeme sayfası</h1>
        <form method="post" action="${baseURL}/odeme/sonuc">
          <button name="token" value="paid:${orderId}">Onayla</button>
          <button name="token" value="refused:${orderId}">Reddet</button>
        </form>`,
    });
  });
}
