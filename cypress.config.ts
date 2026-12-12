import { defineConfig } from 'cypress';

export default defineConfig({
  defaultBrowser: 'chrome',
  video: false,
  screenshotOnRunFailure: false,
  e2e: {},
});
