import { readFileSync } from "node:fs";
import { route } from "../worker/route.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const [tool, file] = process.argv.slice(2);
const response = await route(new Request(`https://cloudwalksolutions.dev/${tool}/${file}`), {
  tools: JSON.parse(read("tools.json")),
  installSh: read("installer/install.sh"),
  installPs1: read("installer/install.ps1"),
  page: read("page/index.html"),
});
if (!response.ok) {
  console.error(`${tool}/${file}: ${response.status}`);
  process.exit(1);
}
process.stdout.write(await response.text());
