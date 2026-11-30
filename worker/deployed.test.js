import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the Worker as Terraform deploys it serves an installer", async () => {
  const assets = {
    tools: JSON.parse(read("tools.json")),
    installSh: read("installer/install.sh"),
    installPs1: read("installer/install.ps1"),
    page: read("page/index.html"),
  };
  const deployed = join(mkdtempSync(join(tmpdir(), "worker-")), "worker.js");
  writeFileSync(deployed, [`const ASSETS = ${JSON.stringify(assets)};`, read("worker/route.js"), read("worker/entry.js")].join("\n"));
  const worker = (await import(pathToFileURL(deployed))).default;

  const response = await worker.fetch(new Request("https://cloudwalksolutions.dev/shannon", { headers: { "user-agent": "curl/8.7.1" } }));

  assert.match(await response.text(), /^repository="cloudwalksolutions\/shannon-cli"$/m);
});
