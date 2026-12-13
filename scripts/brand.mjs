/** Generate the README artwork at print resolution with the product's actual fonts. */
import { readFileSync as read, mkdirSync } from "node:fs";
import { chromium } from "playwright";
const b = await chromium.launch(
  process.env.USE_CHROME ? { channel: "chrome" } : {},
);
const page = await b.newPage({ deviceScaleFactor: 2 });
const font = (name, path) =>
  `@font-face{font-family:${name};src:url(data:font/woff2;base64,${read(`node_modules/@fontsource-variable/${path}/files/${path}-latin-wght-normal.woff2`).toString("base64")}) format('woff2');font-weight:100 900}`;
const logo = read("studio/wordmark.svg", "utf8");
const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460">
<defs>
<linearGradient id="r" x1="0" y1=".75" x2="1" y2=".15">
 <stop offset="0" stop-color="#78958a"/><stop offset=".34" stop-color="#b5d4a0"/><stop offset=".59" stop-color="#e0ffb3"/><stop offset=".83" stop-color="#caff87"/><stop offset="1" stop-color="#67825d"/>
</linearGradient>
</defs>
<g fill="none" stroke="url(#r)">
${Array.from({ length: 76 }, (_, i) => {
  const t = i / 75;
  return `<path d="M-5 ${350 + 35 * t} C155 ${350 - 68 * t} 220 ${10 + 410 * t} 355 ${169 + 169 * t} S538 ${630 - 468 * t} 645 ${208 - 159 * t} Q731 ${-56 - 60 * t} 955 ${187 + 95 * t}" opacity="${0.38 + 0.59 * t}" stroke-width="${i % 9 === 0 ? 1.8 : 1.05}"/>`;
}).join("")}</g></svg>`;
const style = `
${font("Geist", "geist")}${font("Mono", "geist-mono")}
*{box-sizing:border-box}body{--lime:#c7fc96;position:relative;overflow:hidden;isolation:isolate;margin:0;background:#14181b;color:#f8f9f7;font-family:Geist;min-height:100vh}
body:before,body:after{content:'';position:absolute;inset:0;z-index:-3}
body:before{background:radial-gradient(ellipse at 78% 56%,#23332e 0%,transparent 53%),linear-gradient(110deg,#101317 22%,#1c2324)}
body:after{background:radial-gradient(#b3bdb34d .95px,transparent 1px) 0 0/20px 20px, linear-gradient(90deg,#cce6e506 1px,transparent 1px) 29px 0 /100px 100px,linear-gradient(#cce6e506 1px,transparent 1px) 0 29px /100px 100px;mask-image:linear-gradient(90deg,#0001 0%,#000a 56%,#000);z-index:-2}
.grid{position:absolute;inset:0;z-index:-1}
.grid svg{display:block;height:100%;width:100%}
.cover{padding:54px 66px}
.logo{width:229px;line-height:0}
h1{font-weight:530;font-size:139px;line-height:1.02;letter-spacing:-.08em;margin:48px 0 20px -7px}
em{font-style:normal;color:var(--lime)}
p{font-size:27px;letter-spacing:-.025em;font-weight:440;line-height:1.25;margin:0;color:#dae2dd}
.legend{display:flex;gap:12px;align-items:center;margin-top:35px;font:500 14px Mono;text-transform:uppercase;letter-spacing:.07em;color:#c2c9c8}
.dot{width:8px;height:8px;border-radius:50%;background:var(--lime)}
.art{position:absolute;right:-73px;top:12px;width:850px;z-index:-1;mask-image:linear-gradient(90deg,transparent,#000 21%,#000 95%)}
.flag{position:absolute;border-radius:5px;background:#131a1bd9;border:1px solid #566552;padding:5px 10px;color:#defdbf;font:500 15px Mono;letter-spacing:.02em;text-transform:uppercase}
.flag:before{content:'';display:block;width:7px;height:7px;border-radius:50%;background:#e2ffab;position:absolute;left:12px;top:-24px;box-shadow:0 0 0 6px #dcff9428,0 0 0 7px #30403f}
.band{padding:0 38px;min-height:100vh;display:flex;gap:23px;align-items:center}
.mark{overflow:hidden;width:42px;opacity:.92;flex:none}
.mark svg{width:261px;display:block}
.count{font:510 20px Mono;letter-spacing:-.015em;color:var(--lime);padding:5px 10px;border:1px solid #899b7a80;border-radius:6px}
h2{font-size:41px;font-weight:550;letter-spacing:-.045em;line-height:1;margin:0 0 2px}
.band .art{right:40px;width:610px;opacity:.77;mask-image:linear-gradient(90deg,transparent,#000 35%,#0007 75%,transparent 94%);transform:rotate(-6deg)}
.band .mark{margin-left:auto}.blue:before{background:linear-gradient(110deg,#0f4cd4,#206cf4 50%,#154bba)}
.blue:after{background:linear-gradient(90deg,#a4cfff24 1px,transparent 1px) 29px 0/40px 40px,linear-gradient(#a4cfff24 1px,transparent 1px) 0 29px/40px 40px;mask-image:none}
.brand-end{padding:0 55px;display:flex;align-items:center;justify-content:space-between;height:100vh}
.brand-end .logo{width:328px}
.brand-end .cta{letter-spacing:-.025em;font-size:27px;font-weight:490}
.social h1{font-size:159px}.social .logo{width:301px}.social .art{top:112px;right:-175px}.social .flag{display:none}.social .cover{padding:93px 60px}
`;
const grid = `<div class="grid"><svg xmlns="http://www.w3.org/2000/svg"><pattern id="grid" x="19" y="19" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M10 4V16M4 10H16" stroke="#c0cbcf" stroke-width="1.1" opacity=".32"/></pattern><rect fill="url(#grid)" width="100%" height="100%"/></svg></div>`;
const cover = `<div class="cover"><div class="logo">${logo}</div><h1>Hook Lab<em>.</em></h1><p>Study real reels.<br>Write a better first line.</p><div class="legend"><i class="dot"></i>By Brody Glanville &nbsp; / &nbsp; Apify required</div></div>
<div class="art">${art}</div>${[
  [657, 349, "01 Open"],
  [873, 273, "02 Turn"],
  [1118, 134, "03 Proof"],
]
  .map(
    ([x, y, t]) =>
      `<div class="flag" style="left:${x}px;top:${y}px">${t}</div>`,
  )
  .join("")}`;
mkdirSync("docs/assets", { recursive: true });
async function panel(name, html, height, cl = "") {
  await page.setViewportSize({ width: 1280, height });
  await page.setContent(
    `<!doctype html><meta charset=utf-8><style>${style}</style><body class="${cl}">${grid}${html}</body>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    scale: name === "social" ? "css" : "device",
    ...(name === "social"
      ? { path: "docs/assets/social.png" }
      : { type: "jpeg", quality: 95, path: `docs/assets/${name}.jpg` }),
  });
}
try {
  await panel("cover", cover, 456);
  const bands = [
    ["quick-start", "Start with Apify"],
    ["research", "Find the opening"],
    ["write", "Write, review, film"],
    ["build", "Inside the repo"],
  ];
  for (const [i, [name, title]] of bands.entries()) {
    await panel(
      name,
      `<div class="band"><span class="count">0${i + 1}</span><h2>${title}</h2><div class="art" style="top:-${60 + i * 26}px">${art}</div><div class="mark">${logo}</div></div>`,
      108,
    );
  }
  await panel(
    "founderos",
    `<div class="brand-end"><div class="logo">${logo}</div><div class="cta">Explore the full workspace &nbsp; ↗</div></div>`,
    150,
    "blue",
  );
  // Emit the 1x share card last so subsequent artwork never inherits a CSS-scale capture.
  await panel("social", cover, 640, "social");
} finally {
  await b.close();
}
