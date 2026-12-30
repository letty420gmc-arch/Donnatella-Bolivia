import { resolve } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';

const pages = readdirSync('mockups', { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`mockups/${d.name}/index.html`))
  .map((d) => [d.name, resolve(`mockups/${d.name}/index.html`)]);

export default defineConfig({
  build: {
    rolldownOptions: {
      input: { main: resolve('index.html'), galeria: resolve('mockups/index.html'), ...Object.fromEntries(pages) },
    },
  },
});
