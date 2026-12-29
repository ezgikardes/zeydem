import { defineConfig, devices } from "@playwright/test";

export const sizes = [
  { name: "bilgisayar", use: { ...devices["Desktop Chrome"] } },
  // Until ZEY-42: pages wider than the screen make Playwright's mobile mode click the wrong spot
  { name: "telefon", use: { ...devices["Pixel 7"], isMobile: false } },
];

export default defineConfig({
  testDir: "e2e",
  testIgnore: "live/**",
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:3100" },
  projects: sizes,
});
