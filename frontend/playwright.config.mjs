import { defineConfig } from "@playwright/test";

const adminPassword = process.env.ADMIN_PASSWORD || "";
const dbUrl = process.env.DB_URL || "";
const dbPassword = process.env.DB_PASSWORD || "";
const javaHome = process.env.JAVA_HOME;
const pathSep = process.platform === "win32" ? ";" : ":";
const enrichedPath = javaHome
  ? `${javaHome}${process.platform === "win32" ? "\\bin" : "/bin"}${pathSep}${process.env.PATH || ""}`
  : process.env.PATH || "";

export default defineConfig({
  testDir: "../tests/e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://127.0.0.1:8080",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    cwd: "../backend",
    command:
      process.platform === "win32"
        ? ".\\mvnw.cmd spring-boot:run -DskipTests"
        : "./mvnw spring-boot:run -DskipTests",
    url: "http://127.0.0.1:8080/api/v1/health",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: {
      ...process.env,
      ...(javaHome ? { JAVA_HOME: javaHome } : {}),
      PATH: enrichedPath,
      DB_URL: dbUrl,
      DB_USERNAME: process.env.DB_USERNAME || "postgres",
      DB_PASSWORD: dbPassword,
      ADMIN_PASSWORD: adminPassword,
      AUTH_SECRET:
        process.env.AUTH_SECRET ||
        "IntipalkaE2ETestSecretKey32CharactersMinimum!",
    },
  },
});
