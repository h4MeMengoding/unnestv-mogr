// Copy ffmpeg core builds and caption fonts to public/ so they are served same-origin (COEP).
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const nm = "node_modules";
const pub = "public";
// ESM builds: the ffmpeg class worker runs as a module worker and import()s the core.
// The class worker itself is served from public/ because bundlers break its dynamic import().
const ffmpeg = [
  ["@ffmpeg/core-mt/dist/esm", "ffmpeg/core-mt", ["ffmpeg-core.js", "ffmpeg-core.wasm", "ffmpeg-core.worker.js"]],
  ["@ffmpeg/core/dist/esm", "ffmpeg/core", ["ffmpeg-core.js", "ffmpeg-core.wasm"]],
  ["@ffmpeg/ffmpeg/dist/esm", "ffmpeg/class", ["worker.js", "const.js", "errors.js"]],
];
for (const [src, dst, files] of ffmpeg) {
  mkdirSync(join(pub, dst), { recursive: true });
  for (const f of files) cpSync(join(nm, src, f), join(pub, dst, f));
}

const fonts = ["montserrat", "fira-sans", "inter", "poppins", "roboto", "open-sans", "plus-jakarta-sans"];
mkdirSync(join(pub, "fonts"), { recursive: true });
for (const pkg of fonts) {
  for (const w of [400, 600, 700, 800]) {
    const f = `${pkg}-latin-${w}-normal.woff2`;
    const src = join(nm, "@fontsource", pkg, "files", f);
    if (!existsSync(src)) throw new Error(`font tidak ada: ${src}`);
    cpSync(src, join(pub, "fonts", f));
  }
}
console.log("aset ffmpeg dan font disalin ke public/");
