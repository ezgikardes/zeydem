import { test, type Page } from "@playwright/test";

// One named step in the report, with a screenshot of how it ended
export async function step(page: Page, name: string, action: () => Promise<void>): Promise<void> {
  await test.step(name, async () => {
    await action();
    await test.info().attach(name, { body: await page.screenshot(), contentType: "image/png" });
  });
}
