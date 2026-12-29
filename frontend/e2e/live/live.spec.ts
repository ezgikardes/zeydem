import { expect, test } from "@playwright/test";
import { step } from "../step";

// Every order and login is a POST, so none can leave the page
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) =>
    route.request().method() === "GET" ? route.continue() : route.abort(),
  );
});

test("C1: the product list shows a product with its name and price", async ({ page }) => {
  await step(page, "Ürün listesi açılır", async () => {
    await page.goto("/urunler");
    const product = page.getByRole("main").getByRole("listitem").first();
    await expect(product.getByRole("heading")).toHaveText(/\S/);
    await expect(product.getByText(/\d,\d{2} TL$/)).toBeVisible();
  });
});

test("C2: a product goes into the cart and the checkout form opens", async ({ page }) => {
  await step(page, "İlk ürün sepete eklenir", async () => {
    await page.goto("/urunler");
    await page.getByRole("main").getByRole("listitem").first().getByRole("link").click();
    await page.getByRole("button", { name: "Sepete ekle" }).click();
    await expect(page.getByRole("link", { name: "Sepet (1)" })).toBeVisible();
  });

  await step(page, "Ödeme formu açılır", async () => {
    await page.getByRole("link", { name: "Sepet (1)" }).click();
    await page.getByRole("link", { name: "Ödemeye geç" }).click();
    await expect(page.getByRole("heading", { name: "Teslimat bilgileri" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Siparişi tamamla" })).toBeVisible();
  });
});

test("C3: the producer's login page opens", async ({ page }) => {
  await step(page, "Giriş sayfası açılır", async () => {
    await page.goto("/yonetim/giris");
    await expect(page.getByLabel("Kullanıcı adı")).toBeVisible();
    await expect(page.getByLabel("Şifre")).toBeVisible();
  });
});
