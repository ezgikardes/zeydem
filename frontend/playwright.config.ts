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
  webServer: [
    {
      // test-run adds the test classes, so FakePaymentGateway stands in for iyzico (decision 011)
      command: "./mvnw -q spring-boot:test-run -Dspring-boot.run.profiles=test",
      cwd: "../backend",
      env: { PORT: "8099" },
      url: "http://localhost:8099/health",
      timeout: 180_000,
    },
    {
      command: "npm run build && npm run start -- --port 3100",
      env: { BACKEND_URL: "http://localhost:8099", NEXT_DIST_DIR: ".next-e2e" },
      url: "http://localhost:3100/sepet",
      timeout: 180_000,
    },
  ],
});
