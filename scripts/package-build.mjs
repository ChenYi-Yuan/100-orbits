import { readFile, writeFile, unlink, readdir, mkdir, copyFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const offline = resolve('dist-offline');
const filename = '100-Orbits.html';
const artifact = resolve(offline, filename);

if (process.argv[2] === 'inline') {
  const entry = resolve(offline, 'index.html');
  let html = await readFile(entry, 'utf8');
  const script = /<script\b[^>]*\bsrc="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/g;
  const style = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="(\.\/assets\/[^"]+\.css)"[^>]*>/g;
  const scripts = [...html.matchAll(script)];
  const styles = [...html.matchAll(style)];
  if (scripts.length !== 1 || styles.length !== 1) throw new Error('Expected one JS and one CSS bundle.');
  const emitted = await readdir(resolve(offline, 'assets'));
  if (emitted.length !== 2) throw new Error('Unexpected assets would leave the offline build incomplete.');
  const js = await readFile(resolve(offline, scripts[0][1]), 'utf8');
  const css = await readFile(resolve(offline, styles[0][1]), 'utf8');
  const cssUrls = [...css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)];
  if (/@import\b/i.test(css) || cssUrls.some(([, , url]) => !url.startsWith('data:') && !url.startsWith('#'))) {
    throw new Error('Offline CSS references a separate resource.');
  }
  html = html.replace(scripts[0][0], () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>');
  html = html.replace(styles[0][0], () => '<style>' + css.replace(/<\/style/gi, '<\\/style') + '</style>');
  await writeFile(artifact, html);
  await unlink(entry);
  for (const name of emitted) await unlink(resolve(offline, 'assets', name));
} else if (process.argv[2] === 'release') {
  const downloads = resolve('dist', 'downloads');
  await mkdir(downloads, { recursive: true });
  const target = resolve(downloads, filename);
  await copyFile(artifact, target);
  for (const file of [resolve('dist/index.html'), target]) {
    if (!(await stat(file)).size) throw new Error('Empty release file: ' + file);
  }
} else {
  throw new Error('Use inline or release.');
}
