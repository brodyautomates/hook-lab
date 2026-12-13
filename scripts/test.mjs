import { spawnSync } from "node:child_process";
for (const [tool, args] of [
  ["tsc", ["--noEmit"]],
  [
    process.execPath,
    ["--test", "studio/tests/pairs.mjs", "studio/tests/metrics.mjs"],
  ],
  [
    process.env.PYTHON || (process.platform === "win32" ? "python" : "python3"),
    ["-B", "-m", "unittest", "discover", "-s", "tests"],
  ],
]) {
  const result = spawnSync(tool, args, {
    stdio: "inherit",
    shell: process.platform === "win32" && tool === "tsc",
  });
  if (result.status !== 0) process.exit(result.status || 1);
}
