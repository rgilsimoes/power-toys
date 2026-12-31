import { readFileSync, rmSync, writeFileSync } from "node:fs";

function replace(path, changes) {
  let text = readFileSync(path, "utf8");
  for (const [original, replacement] of changes) {
    const updated = text.replace(original, replacement);
    if (updated === text) {
      throw new Error(`Branding target changed in ${path}: ${original}`);
    }
    text = updated;
  }
  writeFileSync(path, text);
}

const mark =
  "M 28,46 H 57 V 70 H 28 Z M 63,46 H 96 V 56 H 63 Z M 63,62 H 96 V 72 H 63 Z M 28,76 H 96 V 86 H 28 Z";
replace("apps/web/src/components/t3WordmarkPath.ts", [
  [/export const T3_WORDMARK_PATH =\s*"[^"]+";/, `export const T3_WORDMARK_PATH = "${mark}";`],
  ['The "T3" glyphs', "The Power Toys mark"],
]);
replace("apps/web/vite.config.ts", [['baseName: "T3 Code"', 'baseName: "Power Toys"']]);
replace("apps/web/src/branding.ts", [
  ['injectedDesktopAppBranding?.baseName ?? "T3 Code"', '"Power Toys"'],
  ["  injectedDesktopAppBranding?.displayName ??\n", ""],
]);
replace("apps/web/src/components/sidebar/SidebarChrome.tsx", [
  ['import { T3Wordmark } from "../T3Wordmark";\n', ""],
  [
    'className="inline-flex min-w-0 items-baseline gap-1 text-sm font-medium tracking-tight"',
    'className="inline-flex min-w-0 items-center gap-1 text-sm font-medium tracking-tight"',
  ],
  [
    '<T3Wordmark aria-label="T3" className="h-[1cap] w-auto shrink-0" />',
    '<img src="/power-toys-mark.png" alt="" className="size-5 shrink-0 rounded-sm" />',
  ],
  ['{"Code"}', '{"Power Toys"}'],
]);
replace("apps/web/index.html", [
  ['<link rel="icon" href="/favicon.ico" sizes="48x48" />', '<link rel="icon" href="/power-toys-mark.png" type="image/png" />'],
  ['    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />\n', ""],
  ['    <link rel="manifest" href="/manifest.webmanifest" />\n', ""],
  ['    <script>\n      // Apply the desktop preload\'s branding before the browser parses the title below\n      // so Electron doesn\'t briefly show the web build\'s channel in the window title.\n      const desktopDisplayName = window.desktopBridge?.getAppBranding?.()?.displayName;\n      if (desktopDisplayName) document.title = desktopDisplayName;\n    </script>\n', ""],
  ["<title>T3 Code</title>", "<title>Power Toys</title>"],
  ['aria-label="T3 Code splash screen"', 'aria-label="Power Toys splash screen"'],
  ['src="/apple-touch-icon.png" alt="T3 Code"', 'src="/power-toys-splash.jpg" alt="Power Toys" width="1344" height="756" fetchpriority="high"'],
  ['    </style>\n', '    </style>\n    <link rel="stylesheet" href="/power-toys-splash.css" />\n'],
  ["T3 Code opens when it's done.", "Power Toys opens when it's done."],
]);

const publicDir = "apps/web/public";
for (const path of [
  ".well-known", "apple-touch-icon.png", "favicon-16x16.png", "favicon-32x32.png",
  "favicon.ico", "icon-192x192.png", "icon-512x512.png", "manifest.webmanifest",
]) {
  rmSync(`${publicDir}/${path}`, { recursive: true, force: true });
}
