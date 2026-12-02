// Copy ffmpeg core builds and caption fonts to public/ so they are served same-origin (COEP).
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const nm = "node_modules";
const pub = "public";
const ffmpeg = [
  ["@ffmpeg/core-mt/dist/umd", "ffmpeg/core-mt", ["ffmpeg-core.js", "ffmpeg-core.wasm", "ffmpeg-core.worker.js"]],
  ["@ffmpeg/core/dist/umd", "ffmpeg/core", ["ffmpeg-core.js", "ffmpeg-core.wasm"]],
];
for (const [src, dst, files] of ffmpeg) {
  mkdirSync(join(pub, dst), { recursive: true });
  for (const f of files) cpSync(join(nm, src, f), join(pub, dst, f));
}

const fonts = ["montserrat", "fira-sans", "inter", "poppins", "roboto", "open-sans", "plus-jakarta-sans"];
mkdirSync(join(pub, "fonts"), { recursive: true });
for (const pkg of fonts) {
  for (const w of [400, 600, 700]) {
    const f = `${pkg}-latin-${w}-normal.woff2`;
    const src = join(nm, "@fontsource", pkg, "files", f);
    if (!existsSync(src)) throw new Error(`font tidak ada: ${src}`);
    cpSync(src, join(pub, "fonts", f));
  }
}
console.log("aset ffmpeg dan font disalin ke public/");
