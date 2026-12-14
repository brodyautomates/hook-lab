// Preview and install choices are native radio groups. Only the defaults,
// clipboard and media shortcuts need scripting.
const platform = navigator.platform || "";
const initialOS = /Win/.test(platform)
  ? "windows"
  : /Linux/.test(platform)
    ? "linux"
    : "mac";
document.getElementById("os-" + initialOS).checked = true;

for (const button of document.querySelectorAll(".copy")) {
  const code = button.previousElementSibling;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = "Selected";
    }
  });
}
document.querySelector(".platforms").addEventListener("change", () => {
  for (const button of document.querySelectorAll(".copy"))
    button.textContent = "Copy";
});

// A Pages node can serve an empty asset with a successful status. Retry the
// original from this public repository once, including mobile picture sources.
const originalAssets =
  "https://raw.githubusercontent.com/brodyautomates/hook-lab/main/docs/assets/";
for (const image of document.images) {
  const retry = () => {
    const backup = (source) =>
      originalAssets +
      new URL(source, document.baseURI).pathname.split("/").pop();
    const mobile = image.closest("picture")?.querySelector("source");
    if (mobile) mobile.srcset = backup(mobile.srcset);
    image.src = backup(image.src);
    const full = image.closest(".view")?.querySelector(".expand");
    if (full) full.href = image.src;
  };
  if (image.complete && !image.naturalWidth) retry();
  else image.addEventListener("error", retry, { once: true });
}

const player = document.querySelector(".film video");
const playButton = document.querySelector(".play");
const message = document.querySelector("#video-status");

function play(at) {
  message.hidden = true;
  if (at !== undefined) player.currentTime = at;
  else if (player.ended) player.currentTime = 0;
  player.play().catch((error) => {
    if (error.name === "AbortError") return;
    if (
      player.error ||
      player.networkState === HTMLMediaElement.NETWORK_NO_SOURCE
    ) {
      showFailure();
    } else {
      playButton.hidden = true;
      player.focus({ preventScroll: true });
    }
  });
}
function showFailure() {
  playButton.hidden = true;
  message.textContent =
    "Playback is unavailable here. Use Download MP4 below to watch the walkthrough.";
  message.hidden = false;
}

playButton.hidden = false;
playButton.addEventListener("click", () => play());
player.addEventListener("play", () => {
  playButton.hidden = true;
  message.hidden = true;
});
player.addEventListener("ended", () => {
  playButton.hidden = false;
});
player.addEventListener("error", showFailure);
player
  .querySelector("source:last-child")
  .addEventListener("error", showFailure);
function ordinaryClick(event) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  );
}
for (const link of document.querySelectorAll(".chapters a")) {
  link.addEventListener("click", (event) => {
    if (!ordinaryClick(event)) return;
    event.preventDefault();
    player.scrollIntoView({ block: "nearest" });
    play(Number(link.hash.slice(3)));
  });
}
for (const link of document.querySelectorAll('a[href="#watch"]')) {
  link.addEventListener("click", (event) => {
    if (ordinaryClick(event)) play();
  });
}
function syncSection() {
  if (location.hash === "#watch") player.preload = "metadata";
  else if (!player.paused) player.pause();
}
syncSection();
window.addEventListener("hashchange", syncSection);
