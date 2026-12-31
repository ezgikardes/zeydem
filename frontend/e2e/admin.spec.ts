import { expect, test } from "@playwright/test";
import { goToPayment } from "./goToPayment";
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

test("E6: the producer sees a paid order in the list", async ({ page }) => {
  await goToPayment(page);
  let number = "";

  await step(page, "Ödeme onaylanır", async () => {
    await page.getByRole("button", { name: "Onayla" }).click();
    const line = page.getByText(/^Sipariş no: \d+$/);
    await expect(line).toBeVisible();
    number = (await line.innerText()).replace(/\D/g, "");
  });

  await step(page, "Üretici giriş yapar", async () => {
    await page.goto("/yonetim/giris");
    // The test-only account in backend/src/test/resources/application-test.yaml
    await page.getByLabel("Kullanıcı adı").fill("test-uretici");
    await page.getByLabel("Şifre").fill("test-sifre");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByRole("heading", { name: "Siparişler" })).toBeVisible();
  });

  await step(page, "Sipariş listede Ödendi olarak durur", async () => {
    // By its number, not by position: the other screen size places orders at the same time
    const row = page
      .getByRole("row")
      .filter({ has: page.getByRole("cell", { name: number, exact: true }) });
    await expect(row.getByRole("cell", { name: "Ödendi" })).toBeVisible();
  });

  // The table may scroll inside its own box; the page itself must not
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("E7: the producer opens a paid order and goes back to the list", async ({ page }) => {
  await goToPayment(page);
  let number = "";

  await step(page, "Ödeme onaylanır", async () => {
    await page.getByRole("button", { name: "Onayla" }).click();
    const line = page.getByText(/^Sipariş no: \d+$/);
    await expect(line).toBeVisible();
    number = (await line.innerText()).replace(/\D/g, "");
  });

  await step(page, "Üretici giriş yapar", async () => {
    await page.goto("/yonetim/giris");
    // The test-only account in backend/src/test/resources/application-test.yaml
    await page.getByLabel("Kullanıcı adı").fill("test-uretici");
    await page.getByLabel("Şifre").fill("test-sifre");
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.getByRole("heading", { name: "Siparişler" })).toBeVisible();
  });

  // The table may scroll inside its own box; the page itself must not
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await step(page, "Listede siparişin tarihine tıklanır", async () => {
    const row = page
      .getByRole("row")
      .filter({ has: page.getByRole("cell", { name: number, exact: true }) });
    const date = row.getByRole("cell").nth(1);
    await expect(date).toBeVisible();
    // Forced: the number's link is stretched over the row and takes the click on the date
    await date.click({ force: true });
    await expect(page.getByRole("heading", { name: `Sipariş ${number}` })).toBeVisible();
  });

  await step(page, "Siparişin ürünü, telefonu ve adresi görünür", async () => {
    await expect(page.getByText("Natürel Sızma Zeytinyağı 1 L × 1")).toBeVisible();
    await expect(page.getByText(/0532 123 45 67/)).toBeVisible();
    await expect(page.getByText(/Test Mah\. 12\. Sok\. No 3/)).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
  });

  await step(page, "Listeye dönülür", async () => {
    await page.getByRole("link", { name: "← Siparişler" }).click();
    await expect(page.getByRole("heading", { name: "Siparişler" })).toBeVisible();
    await expect(page).toHaveURL("/yonetim/siparisler");
  });
});
