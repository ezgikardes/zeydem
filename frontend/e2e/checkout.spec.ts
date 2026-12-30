import { expect, test } from "@playwright/test";
import { goToPayment } from "./goToPayment";
import { step } from "./step";

test("E1: a paid order shows its number and empties the cart", async ({ page }) => {
  await goToPayment(page);

  await step(page, "Ödeme onaylanır", async () => {
    await page.getByRole("button", { name: "Onayla" }).click();
    await expect(page.getByRole("heading", { name: "Siparişiniz alındı" })).toBeVisible();
    await expect(page.getByText(/^Sipariş no: \d+$/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Sepet (0)" })).toBeVisible();
  });
});

test("E2: a refused payment returns to the checkout and keeps the cart", async ({ page }) => {
  await goToPayment(page);

  await step(page, "Ödeme reddedilir", async () => {
    await page.getByRole("button", { name: "Reddet" }).click();
    await expect(page.getByText("Ödeme tamamlanamadı")).toBeVisible();
    await expect(page.getByRole("link", { name: "Sepet (1)" })).toBeVisible();
    await expect(page.getByText("Natürel Sızma Zeytinyağı 1 L × 1")).toBeVisible();
  });
});
