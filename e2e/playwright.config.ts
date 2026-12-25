import { defineConfig, devices } from '@playwright/test'
const exe = process.env.CHROME, use = { launchOptions: exe ? { executablePath: exe } : {} }
export default defineConfig({
  testDir: '.', timeout: 60_000, workers: 2, fullyParallel: true, reporter: 'list',
  use: { baseURL: 'http://localhost:8799', trace: 'retain-on-failure' },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], ...use } }, { name: 'phone', use: { ...devices['Pixel 7'], ...use }, grep: /@phone/ }, { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 834, height: 1112 }, ...use }, grep: /@phone/ },
    // Safari and Firefox engines. Run with: npx playwright install webkit firefox, then ENGINES=1 npm run test:e2e
    ...(process.env.ENGINES ? [{ name: 'iphone-safari', use: { ...devices['iPhone 14'] }, grep: /@phone|fits a/ }, { name: 'ipad-safari', use: { ...devices['iPad Pro 11'] }, grep: /@phone/ }, { name: 'mac-safari', use: { ...devices['Desktop Safari'] }, grep: /@phone/ }, { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grep: /@phone|fits a/ }] : [])],
  webServer: { command: 'node packages/server/dist/index.js', cwd: '..', url: 'http://localhost:8799/api/health', env: { PORT: '8799', DATABASE_PATH: ':memory:' }, reuseExistingServer: false },
})
