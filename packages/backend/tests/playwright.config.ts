import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: './',
  timeout: 30000,

  use: {
    headless: false,
  },

  projects: [{
    name: 'firefox',
    use: { ...devices['Desktop Firefox'] },
  }],

  webServer: {
    command: 'npm run dev',
    port: 8080,
    reuseExistingServer: true,
  }
})