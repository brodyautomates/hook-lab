/** Seek a second local video element. The file never crosses the network. */
export type Frame = { at: number; src: string; change: number; edge: boolean };
async function wait(el: HTMLVideoElement, event: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      el.removeEventListener(event, ok);
      el.removeEventListener("error", fail);
      signal.removeEventListener("abort", fail);
    };
    const ok = () => {
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error("Could not read these frames. Try an H.264 MP4 file."));
    };
    const timer = setTimeout(fail, 8000);
    el.addEventListener(event, ok, { once: true });
    el.addEventListener("error", fail, { once: true });
    signal.addEventListener("abort", fail, { once: true });
    if (signal.aborted) fail();
  });
}
export async function inspect(
  url: string,
  signal: AbortSignal,
  onProgress: (p: number) => void,
) {
  const movie = document.createElement("video");
  movie.muted = true;
  movie.playsInline = true;
  movie.preload = "auto";
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("This browser cannot read frames.");
  try {
    const ready = wait(movie, "loadeddata", signal);
    movie.src = url;
    await ready;
    if (
      !Number.isFinite(movie.duration) ||
      movie.duration <= 0 ||
      movie.videoWidth === 0
    )
      throw Error("No video track found.");
    canvas.width = 112;
    canvas.height = Math.min(
      240,
      Math.round((112 * movie.videoHeight) / movie.videoWidth),
    );
    const stride = Math.max(0.25, movie.duration / 320);
    let previous: Uint8ClampedArray | undefined;
    const frames: Frame[] = [];
    for (let at = 0; at < movie.duration - 0.02; at += stride) {
      if (signal.aborted) throw Error("Cancelled.");
      if (at > 0) {
        const ready = wait(movie, "seeked", signal);
        movie.currentTime = at;
        await ready;
      }
      ctx.drawImage(movie, 0, 0, canvas.width, canvas.height);
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let dist = 0;
      if (previous)
        for (let i = 0; i < px.length; i += 16) {
          dist +=
            Math.abs(px[i] - previous[i]) +
            Math.abs(px[i + 1] - previous[i + 1]) +
            Math.abs(px[i + 2] - previous[i + 2]);
        }
      const change = dist / (Math.ceil(px.length / 16) * 3 * 255);
      const edge = change > 0.16;
      frames.push({
        at,
        change,
        edge,
        src:
          frames.length === 0 ||
          edge ||
          frames.length % Math.max(1, Math.floor(2 / stride)) === 0
            ? canvas.toDataURL("image/jpeg", 0.72)
            : "",
      });
      previous = px;
      if (frames.length % 5 === 0)
        onProgress(Math.round((100 * at) / movie.duration));
    }
    return { frames, stride, duration: movie.duration };
  } finally {
    movie.removeAttribute("src");
    movie.load();
  }
}
