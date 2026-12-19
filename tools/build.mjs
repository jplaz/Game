#!/usr/bin/env node
// Builds Throne Bound.
//
//   node tools/build.mjs
//
// Everything (the game, Bloom's engine and art under it, the sounds, the screens' styles) is
// bundled by esbuild into one script. From it come:
//   dist/index.html + dist/game.js   the game as GitHub Pages serves it
//   dist/artifact.html               one self-contained page, the script inside it, for the
//                                    claude.ai Artifact (whose host supplies <html> and <body>)

import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const FONTS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=EB+Garamond:ital,wght@0,400;0,500;1,400&display=swap';
const BASE = 'html,body{margin:0;height:100%;background:#17130f;overflow:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none}';

const r = await build({
  entryPoints: ['throne/main.ts'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  write: false,
  logLevel: 'warning',
});
const js = r.outputFiles[0].text;

await mkdir('dist', { recursive: true });
await writeFile('dist/game.js', js);
await writeFile(
  'dist/index.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#17130f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>Throne Bound</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M8 1 3 4v5c0 3 2.4 5 5 6 2.6-1 5-3 5-6V4z' fill='%23c9a85a'/></svg>">
<style>${BASE}</style>
</head>
<body>
<script src="game.js"></script>
</body>
</html>
`,
);

// The artifact: one page, nothing fetched but the fonts. (A "</script" inside the code would end
// the script early, so it's written so it can't.)
const inline = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
await writeFile(
  'dist/artifact.html',
  `<title>Throne Bound</title>
<link rel="stylesheet" href="${FONTS}">
<style>${BASE}</style>
<script>
${inline}
</script>
`,
);

const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`dist/game.js ${kb(js.length)}, dist/artifact.html ${kb(inline.length)}`);
