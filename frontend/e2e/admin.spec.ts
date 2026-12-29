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
