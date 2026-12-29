import { expect, test, type Page } from "@playwright/test";
import { fakePaymentPage } from "./fakePayment";
import { step } from "./step";

async function goToPayment(page: Page) {
  await fakePaymentPage(page);

  await step(page, "Ürün sepete eklenir", async () => {
    await page.goto("/urunler/naturel-sizma-zeytinyagi-1l");
    await page.getByRole("button", { name: "Sepete ekle" }).click();
    await expect(page.getByRole("link", { name: "Sepet (1)" })).toBeVisible();
  });

  await step(page, "Sepetten ödemeye geçilir", async () => {
    await page.getByRole("link", { name: "Sepet (1)" }).click();
    await page.getByRole("link", { name: "Ödemeye geç" }).click();
    await expect(page.getByRole("heading", { name: "Teslimat bilgileri" })).toBeVisible();
  });

  await step(page, "Teslimat formu doldurulur", async () => {
    await page.getByLabel("Ad soyad").fill("Test Müşteri");
    await page.getByLabel("Telefon").fill("0532 123 45 67");
    await page.getByLabel("E-posta").fill("test@ornek.com");
    await page.getByLabel("İl", { exact: true }).fill("Manisa");
    await page.getByLabel("İlçe").fill("Yunusemre");
    await page.getByLabel("Açık adres").fill("Test Mah. 12. Sok. No 3");
  });

  await step(page, "Ödeme sayfası açılır", async () => {
    await page.getByRole("button", { name: "Siparişi tamamla" }).click();
    await expect(page.getByRole("button", { name: "Onayla" })).toBeVisible();
  });
}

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
