import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  watch,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import pkg from "../package.json" with { type: "json" };

const repo = resolve(import.meta.dirname, "..");
const source = join(repo, "src");
const cache = join(repo, ".power-toys");
const [task, ...args] = process.argv.slice(2);
const vp = join(repo, "node_modules/.bin/vp");

function run(command, args, cwd = repo) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed (${result.signal ?? result.status})`);
  }
}

function prepareCheckout() {
  const key = createHash("sha256");
  for (const file of [
    "scripts/prepare-frontend.sh",
    "scripts/brand-frontend.mjs",
    "patches/power-toys.patch",
  ]) {
    key.update(readFileSync(join(repo, file)));
  }
  const checkout = join(cache, key.digest("hex").slice(0, 16));
  if (existsSync(checkout)) return checkout;

  mkdirSync(cache, { recursive: true });
  const staging = mkdtempSync(join(cache, "setup-"));
  const upstream = process.env.POWER_TOYS_UPSTREAM;
  try {
    console.log("Preparing the pinned T3 Code checkout…");
    run("bash", [
      join(repo, "scripts/prepare-frontend.sh"),
      staging,
      ...(upstream ? [upstream] : []),
    ]);
    run(process.execPath, [join(repo, "scripts/brand-frontend.mjs")], staging);
    run(vp, ["install", "--frozen-lockfile"], staging);
    try {
      renameSync(staging, checkout);
    } catch (error) {
      // Another invocation may have completed the same checkout while this one installed.
      if (error.code !== "ENOTEMPTY" && error.code !== "EEXIST") throw error;
      if (!existsSync(checkout)) throw error;
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return checkout;
}

function syncSources(checkout) {
  const files = globSync("**/*", { cwd: source, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(source, join(entry.parentPath, entry.name)))
    .sort();
  const manifest = join(checkout, ".power-toys-overlay.json");
  const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : [];
  const current = new Set(files);
  for (const file of previous) {
    if (!current.has(file)) rmSync(join(checkout, file), { force: true });
  }
  for (const file of files) {
    const original = join(source, file);
    const target = join(checkout, file);
    if (existsSync(target) && readFileSync(original).equals(readFileSync(target))) continue;
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(original, target);
  }
  if (JSON.stringify(previous) !== JSON.stringify(files)) {
    const temporary = `${manifest}.${process.pid}`;
    writeFileSync(temporary, JSON.stringify(files));
    renameSync(temporary, manifest);
  }
}

function startDev(checkout, web, localVp) {
  const port = Number(args[0] ?? 5733).toString();
  const host = "127.0.0.1";
  const env = {
    ...process.env,
    PORT: port,
    HOST: host,
    T3CODE_DEV_WEB_HOST: host,
    T3CODE_SINGLE_ORIGIN_DEV: "1",
  };
  delete env.T3CODE_PORT;
  delete env.T3CODE_BUNDLED_DEV;
  delete env.T3CODE_BUILT_DEV;
  const child = spawn(localVp, ["dev", "--host", host, "--port", port, "--strictPort"], {
    cwd: web,
    env,
    stdio: "inherit",
  });
  let timer;
  const watcher = watch(source, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        syncSources(checkout);
      } catch (error) {
        console.error(error);
      }
    }, 75);
  });
  const stop = () => child.kill();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  child.once("error", (error) => console.error(error));
  child.once("close", (code) => {
    clearTimeout(timer);
    watcher.close();
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    process.exitCode = code ?? 1;
  });
  console.log(
    `In T3 Code Desktop, enter http://${host}:${port}/ in Load custom frontend once Vite is ready.`,
  );
}

try {
  if (process.versions.node !== pkg.engines.node)
    throw new Error(`Use Node ${pkg.engines.node} (see .nvmrc).`);
  if (!existsSync(vp)) throw new Error("Run npm ci to install the local tools.");
  if (
    task === "dev" &&
    (args.length > 1 ||
      (args[0] !== undefined &&
        (!/^\d+$/.test(args[0]) || Number(args[0]) < 1 || Number(args[0]) > 65535)))
  ) {
    throw new Error("Use npm run dev -- <port> with a port from 1 to 65535.");
  }

  const checkout = prepareCheckout();
  syncSources(checkout);
  const localVp = join(checkout, "node_modules/.bin/vp");
  const web = join(checkout, "apps/web");
  switch (task) {
    case "setup":
      console.log(`Prepared ${checkout}`);
      break;
    case "dev":
      startDev(checkout, web, localVp);
      break;
    case "test":
      run(
        localVp,
        ["test", "run", "src/powerToys.test.ts", "src/state/composerDispatch.test.ts"],
        join(checkout, "packages/client-runtime"),
      );
      break;
    case "test:browser":
      run(
        localVp,
        [
          "test",
          "run",
          "--project",
          "browser",
          "src/components/powerToys/CompactSidebar.browser.test.tsx",
          "src/components/powerToys/DesktopCompatibility.browser.test.tsx",
          "src/components/powerToys/MaintenanceDashboard.browser.test.tsx",
        ],
        web,
      );
      break;
    case "test:browser:install":
      run(join(web, "node_modules/.bin/playwright"), ["install", "chromium"], web);
      break;
    default:
      throw new Error(`Unknown local frontend task: ${task}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
