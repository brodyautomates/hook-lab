const options = {
  mac: [
    "Double-click Start Hook Lab.command or run the command below in Terminal.",
    "python3 hooklab.py",
  ],
  windows: [
    "Double-click Start Hook Lab.cmd or run the command below in PowerShell.",
    "py -3 hooklab.py",
  ],
  linux: [
    "Open a terminal inside the extracted Hook Lab folder and run this command.",
    "python3 hooklab.py",
  ],
};
const buttons = document.querySelectorAll("[data-os]");
const copy = document.querySelector("#copy");
function show(os) {
  for (const b of buttons)
    b.setAttribute("aria-pressed", String(b.dataset.os === os));
  document.querySelector("#hint").textContent = options[os][0];
  document.querySelector("code").textContent = options[os][1];
  copy.textContent = "Copy";
}
for (const button of buttons)
  button.addEventListener("click", () => show(button.dataset.os));
const system = navigator.platform || "";
show(/Win/.test(system) ? "windows" : /Linux/.test(system) ? "linux" : "mac");
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(
      document.querySelector("code").textContent,
    );
    copy.textContent = "Copied";
  } catch {
    const r = document.createRange();
    r.selectNodeContents(document.querySelector("code"));
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    copy.textContent = "Selected";
  }
});

const views = {
  field: [
    "One dot per reel. Look for openings with both strong views and high engagement.",
    "Breakouts plots relative views and engagement. Rings identify your posts.",
  ],
  today: [
    "Compare the last 30 days with the month before and count recent 3× posts.",
    "Today shows a creator’s median relative views and recent breakout count.",
  ],
  radar: [
    "Trace the words that keep coming up in spoken openings across twelve weeks.",
    "Radar shows a stacked area chart of recurring words in spoken openings.",
  ],
};
const previews = document.querySelectorAll("[data-view]");
const shot = document.querySelector("#shot");
for (const button of previews) {
  button.addEventListener("click", () => {
    const key = button.dataset.view;
    for (const other of previews)
      other.setAttribute("aria-pressed", String(other === button));
    document.querySelector("#insight").textContent = views[key][0];
    shot.alt = views[key][1];
    document.querySelector("picture source").srcset =
      "assets/" + key + "-mobile.jpg";
    shot.src = "assets/" + key + ".jpg";
    document.querySelector("#expand").href = shot.src;
  });
}

const player = document.querySelector("#watch video");
for (const link of document.querySelectorAll(".chapters a")) {
  link.addEventListener("click", (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    player.currentTime = Number(link.hash.slice(3));
    player.scrollIntoView({ block: "nearest" });
    player.play().catch(() => player.focus());
  });
}
