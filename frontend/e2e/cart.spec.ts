import { expect, test, type Page } from "@playwright/test";
import { step } from "./step";

// Measured from the table's own edge, so scrolling it sideways on a phone does not count as a shift
function columnPositions(page: Page): Promise<number[]> {
  return page.getByRole("table").evaluate((table) => {
    const edge = table.getBoundingClientRect().left;
    return [...table.querySelectorAll("th")].map((th) => th.getBoundingClientRect().left - edge);
  });
}

test("E4: the cart's columns do not move when the quantity goes from 2 to 10", async ({ page }) => {
  await step(page, "Sepete 2 badem eklenir", async () => {
    await page.goto("/urunler/cig-badem-500g");
    await page.getByRole("button", { name: "Artır" }).click();
    await page.getByRole("button", { name: "Sepete ekle" }).click();
    await page.getByRole("link", { name: "Sepet (2)" }).click();
    await expect(page.getByRole("table")).toBeVisible();
  });
  const before = await columnPositions(page);

  await step(page, "Adet 10 yapılır", async () => {
    for (let quantity = 3; quantity <= 10; quantity++) {
      await page.getByRole("button", { name: "Artır" }).click();
      await expect(page.getByRole("link", { name: `Sepet (${quantity})` })).toBeVisible();
    }
  });

  expect(await columnPositions(page)).toEqual(before);
});
