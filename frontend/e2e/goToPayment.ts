import { expect, type Page } from "@playwright/test";
import { fakePaymentPage } from "./fakePayment";
import { step } from "./step";

// One bottle in the cart and the form filled, up to the fake payment page (E1, E2, E6, E7)
export async function goToPayment(page: Page) {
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
