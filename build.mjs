// Join everything into one HTML file that opens with a double click.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const js = ['changes', 'band', 'bells', 'chamber', 'line', 'app'].map((m) => {
  const src = read(`src/${m}.js`), names = [...src.matchAll(/^export (?:const|function|class) (\w+)/gm)].map((x) => x[1]);
  // "export const A = 1, B = 2;" gives two names
  for (const [, more] of src.matchAll(/^export const \w+ = '[^']*'((?:, \w+ = '[^']*')+);/gm)) names.push(...[...more.matchAll(/, (\w+) =/g)].map((x) => x[1]));
  const body = src.replace(/^import (\{.+?\}) from '\.\/(\w+)\.js';/gm, 'const $1 = M.$2;').replace(/^export /gm, '');
  return `M.${m} = (() => {\n${body}\nreturn { ${names.join(', ')} };\n})();`;
}).join('\n');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="src/style.css">', () => `<style>\n${read('src/style.css')}</style>`)
  .replace('<script type="module" src="src/app.js"></script>', () => `<script>\n{ const M = {};\n${js}\n}\n</script>`);
if (/src="src|href="src|^import /m.test(html)) throw new Error('A file was not joined');
mkdirSync(new URL('dist', import.meta.url), { recursive: true });
writeFileSync(new URL('dist/ropesight.html', import.meta.url), html);
console.log(`dist/ropesight.html ${(html.length / 1024).toFixed(0)} KB`);
