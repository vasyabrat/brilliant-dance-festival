// Publish only public static content. Never serve repository/config/admin sources.
import { cpSync, mkdirSync, readdirSync, rmSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const pages = [
  'index.html', '404.html', 'about.html', 'camp.html', 'competition.html',
  'contact.html', 'hotel.html', 'judges.html', 'partner-search.html',
  'prizes.html', 'registration.html', 'rules-regulations.html', 'schedule.html',
  'vendors.html', 'favicon.ico',
];
const staticExtensions = new Map([
  ['assets', new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.avif', '.ico', '.pdf', '.woff', '.woff2'])],
  ['css', new Set(['.css'])],
  ['js', new Set(['.js'])],
]);

function copyFile(source) {
  if (!lstatSync(source).isFile()) throw new Error('Public artifact is not a regular file');
  const target = join(dist, relative(root, source));
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target, { dereference: false });
}
function copyPublicTree(folder, extensions) {
  if (!lstatSync(folder).isDirectory()) throw new Error('Public directory is not a real directory');
  for (const name of readdirSync(folder)) {
    if (name.startsWith('.')) continue;
    const entry = join(folder, name);
    const stat = lstatSync(entry);
    if (stat.isSymbolicLink()) throw new Error('Symbolic links are not allowed in public assets');
    if (stat.isDirectory()) copyPublicTree(entry, extensions);
    else if (stat.isFile() && extensions.has(extname(name).toLowerCase())) copyFile(entry);
  }
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
for (const page of pages) {
  copyFile(join(root, page));
  if (page.endsWith('.html')) {
    // The admin link only works when served by the optional local Flask host.
    // Remove this exact footer link from the public copy, not the local source.
    const target = join(dist, page);
    const html = readFileSync(target, 'utf8');
    writeFileSync(target, html.replace(' &middot; <a href="/admin">Admin</a>', ''));
  }
}
for (const [folder, extensions] of staticExtensions) copyPublicTree(join(root, folder), extensions);
