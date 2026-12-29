// Builds the app for GitHub Pages, where it lives in a folder named after the repository.
import { copyFileSync, writeFileSync } from "node:fs";
import { build } from "vite";

const outDir = "dist-pages";
await build({ base: "/Wellness/", build: { outDir } });
// Pages answers an unknown address with this file, so refreshing any page still opens the app.
copyFileSync(`${outDir}/index.html`, `${outDir}/404.html`);
writeFileSync(`${outDir}/.nojekyll`, "");
