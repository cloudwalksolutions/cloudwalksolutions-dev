import { defineConfig } from "cypress";
import cypressSplit from "cypress-split";

export default defineConfig({
  numTestsKeptInMemory: 0,
  video: false,

  e2e: {
    baseUrl: process.env.APP_URL ?? "http://localhost:3100",
    supportFile: false,
    setupNodeEvents(on, config) {
      cypressSplit(on, config);
      return config;
    },
  },
});
