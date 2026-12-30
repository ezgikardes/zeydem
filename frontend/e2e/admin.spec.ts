import { expect, test } from "@playwright/test";
import { step } from "./step";

test("E3: the producer logs in and sees the orders page", async ({ page }) => {
  await step(page, "Giriş sayfası açılır", async () => {
    await page.goto("/yonetim/giris");
    await expect(page.getByRole("heading", { name: "Üretici girişi" })).toBeVisible();
  });

  await step(page, "Üretici giriş yapar", async () => {
    // The test-only account in backend/src/test/resources/application-test.yaml
    await page.getByLabel("Kullanıcı adı").fill("test-uretici");
    await page.getByLabel("Şifre").fill("test-sifre");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByRole("heading", { name: "Siparişler" })).toBeVisible();
    await expect(page.getByText("test-uretici")).toBeVisible();
  });
});

test("E5: the producer logs out and the orders page asks for a login again", async ({ page }) => {
  const loginHeading = page.getByRole("heading", { name: "Üretici girişi" });

  await step(page, "Üretici giriş yapmış, Siparişler sayfasında", async () => {
    await page.goto("/yonetim/giris");
    // The test-only account in backend/src/test/resources/application-test.yaml
    await page.getByLabel("Kullanıcı adı").fill("test-uretici");
    await page.getByLabel("Şifre").fill("test-sifre");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByRole("heading", { name: "Siparişler" })).toBeVisible();
  });

  await step(page, "Üretici çıkış yapar", async () => {
    await page.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(loginHeading).toBeVisible();
  });

  await step(page, "Siparişler sayfası yeniden giriş ister", async () => {
    await page.goto("/yonetim/siparisler");
    await expect(loginHeading).toBeVisible();
    await expect(page).toHaveURL("/yonetim/giris");
  });
});
