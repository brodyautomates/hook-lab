import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const child = spawn(
  process.env.PYTHON || (process.platform === "win32" ? "python" : "python3"),
  ["-B", process.env.HOOKLAB_ARTIFACT || "hooklab.py", "--no-browser"],
  {
    env: { ...process.env, APIFY_TOKEN: "", ANTHROPIC_API_KEY: "" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const address = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("server startup timeout")),
      10000,
    );
    let buf = "";
    child.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      const hit = buf.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (hit) {
        clearTimeout(timer);
        resolve(hit[0]);
      }
    });
    child.on("error", reject);
  });
  browser = await chromium.launch(
    process.env.USE_CHROME ? { channel: "chrome" } : {},
  );
  for (const width of [375, 768, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [],
      external = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (req) => {
      if (!req.url().startsWith(address)) external.push(req.url());
    });
    await p.goto(address);
    await p.getByRole("heading", { name: "Connect Apify" }).waitFor();
    assert.equal(await p.locator("input[type=password]").count(), 1);
    assert.equal(await p.locator("nav").count(), 0);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
    assert.deepEqual(external, []);
    const status = await p.evaluate(async () => {
      const r = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hook-Lab": "1" },
        body: "{}",
      });
      return r.status;
    });
    assert.equal(status, 401);
    assert.deepEqual(errors, []);
    console.log("Protected entry page passed at " + width + "px");
    await p.close();
  }
} finally {
  await browser?.close();
  child.kill();
}
