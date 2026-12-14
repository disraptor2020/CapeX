// Inlines the Prompt font (base64 woff2, from @fontsource/prompt, OFL) into index.template.html -> index.html
// usage: node tools/build.mjs <path-to-fontsource-prompt-files-dir>
import fs from 'node:fs';
const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/build.mjs <fontsource prompt files dir>'); process.exit(1); }
const faces = [['thai',400],['latin',400],['thai',600],['latin',600]];
const range = {
  thai: 'U+0E01-0E5B,U+200B-200D,U+25CC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
};
const css = faces.map(([s,w]) => {
  const b64 = fs.readFileSync(`${dir}/prompt-${s}-${w}-normal.woff2`).toString('base64');
  return `@font-face{font-family:'Prompt';font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${range[s]}}`;
}).join('\n');
const out = fs.readFileSync('index.template.html','utf8').replace('/*__FONTS__*/', css);
fs.writeFileSync('index.html', out);
console.log('index.html', (out.length/1024).toFixed(0)+' KB');
