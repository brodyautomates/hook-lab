// Local by default. Set GUIDE_URL to smoke-test a deployed GitHub Pages build.
import { strict as assert } from "node:assert";
import { chromium } from "playwright";

const root =
  process.env.GUIDE_URL ||
  new URL("../../docs/index.html", import.meta.url).href;
const browser = await chromium.launch(
  process.env.USE_CHROME ? { channel: "chrome" } : {},
);
try {
  for (const [width, height, javaScriptEnabled] of [
    [1360, 820, true],
    [390, 844, true],
    [375, 700, false],
  ]) {
    const mobile = width < 600;
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      javaScriptEnabled,
    });
    const at = (selector) => page.locator(selector);
    const activate = (selector) =>
      mobile ? at(selector).tap() : at(selector).click();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.goto(root);
    for (const key of ["today", "radar", "field"]) {
      for (const selector of [
        "[data-view=" + key + "]",
        ".view:visible .image-tabs [for=view-" + key + "]",
      ]) {
        await activate(selector);
        assert.equal(await at(".view:visible").count(), 1);
        const img = at("#" + key + "-panel img");
        assert(await img.isVisible());
        await img.evaluate((node) => node.decode());
        assert(
          (await img.evaluate((node) => node.currentSrc)).includes(
            "/" + key + (mobile ? "-mobile" : "") + ".jpg",
          ),
        );
        assert.equal(await page.evaluate(() => scrollY), 0);
      }
    }
    await activate('header a[href="#start"]');
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert((await at(".platforms").boundingBox()).y < height);
    for (const [os, hint, command] of [
      ["windows", "PowerShell", "py -3 hooklab.py"],
      ["mac", "Terminal", "python3 hooklab.py"],
      ["linux", "terminal", "python3 hooklab.py"],
    ]) {
      await activate("[data-os=" + os + "]");
      assert(await at("#os-" + os).isChecked());
      assert((await at(".instructions:visible p").innerText()).includes(hint));
      assert.equal(await at("code:visible").innerText(), command);
    }
    await page.goto("about:blank");
    await page.goto(root + "#watch");
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert((await at("video").boundingBox()).y < height);
    assert(await at("video").evaluate((v) => v.controls));
    if (javaScriptEnabled) {
      await activate(".play");
      await page.waitForFunction(
        () => document.querySelector("video").currentTime > 0.1,
      );
      await activate(".chapters a:last-child");
      await page.waitForFunction(() => {
        const video = document.querySelector("video");
        return (
          video.currentTime > 51.7 &&
          video.videoWidth > 0 &&
          !video.paused &&
          !video.seeking
        );
      });
    }
    assert.deepEqual(errors, []);
    console.log(
      "Guide passed",
      width,
      height,
      javaScriptEnabled ? "with playback" : "without scripts",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
