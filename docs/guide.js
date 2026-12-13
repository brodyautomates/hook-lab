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
