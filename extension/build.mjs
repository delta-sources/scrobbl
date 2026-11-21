import { build } from "esbuild";
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("dist", { recursive: true });

const common = {
  bundle: true,
  format: "esm",
  target: ["chrome120"],
  sourcemap: true,
};

await Promise.all([
  build({ ...common, entryPoints: ["src/background/index.ts"], outfile: "dist/background.js" }),
  build({ ...common, entryPoints: ["src/content/index.ts"], outfile: "dist/content.js" }),
  build({ ...common, entryPoints: ["src/popup/index.ts"], outfile: "dist/popup.js" }),
  build({ ...common, entryPoints: ["src/options/index.ts"], outfile: "dist/options.js" }),
]);

cpSync("manifest.json", "dist/manifest.json");
cpSync("src/popup/popup.html", "dist/popup.html");
cpSync("src/options/options.html", "dist/options.html");
cpSync("src/popup/popup.css", "dist/popup.css");
cpSync("src/options/options.css", "dist/options.css");
console.log("extension build complete");
