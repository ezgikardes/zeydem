import { defineConfig } from "@playwright/test";
import { sizes } from "./playwright.config";

export default defineConfig({
  testDir: "e2e/live",
  forbidOnly: !!process.env.CI,
  // Longer than one page's wait: the live backend may have to wake up first
  timeout: 120_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "https://zeydem.vercel.app", navigationTimeout: 90_000 },
  projects: sizes,
});
