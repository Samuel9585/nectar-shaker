import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'public', 'assets');

const PRESETS = {
  products: { width: 420, quality: 58 },
  materials: { width: 128, quality: 62 },
  vessels: { width: 280, quality: 62 },
  tools: { width: 96, quality: 60 },
  bg: { width: 1400, quality: 76 },
};

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (/\.jpe?g$/i.test(entry.name) && !entry.name.includes('.tmp')) files.push(full);
  }
  return files;
}

function presetFor(file) {
  const rel = path.relative(ASSETS, file).replaceAll('\\', '/');
  if (rel.startsWith('products/')) return PRESETS.products;
  if (rel.startsWith('materials/')) return PRESETS.materials;
  if (rel.startsWith('vessels/')) return PRESETS.vessels;
  if (rel.startsWith('tools/')) return PRESETS.tools;
  if (rel.startsWith('bg/')) return PRESETS.bg;
  return { width: 280, quality: 62 };
}

async function writeAtomic(target, buffer) {
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, buffer);
  await fs.rename(tmp, target);
}

async function optimizeOne(file) {
  const { width, quality } = presetFor(file);
  const input = await fs.readFile(file);
  const before = input.length;
  const base = file.replace(/\.jpe?g$/i, '');
  const webpOut = `${base}.webp`;

  const image = sharp(input, { failOn: 'none' }).rotate().resize({
    width,
    withoutEnlargement: true,
    fit: 'inside',
  });

  const webpBuf = await image.clone().webp({ quality, effort: 6 }).toBuffer();
  const jpgBuf = await image
    .clone()
    .jpeg({ quality: Math.max(quality - 2, 55), mozjpeg: true })
    .toBuffer();

  await writeAtomic(webpOut, webpBuf);
  await writeAtomic(file, jpgBuf);

  return {
    file: path.relative(ASSETS, file),
    before,
    afterJpg: jpgBuf.length,
    afterWebp: webpBuf.length,
  };
}

const files = await walk(ASSETS);
let beforeTotal = 0;
let afterJpgTotal = 0;
let afterWebpTotal = 0;

for (const file of files) {
  try {
    const result = await optimizeOne(file);
    beforeTotal += result.before;
    afterJpgTotal += result.afterJpg;
    afterWebpTotal += result.afterWebp;
    const pct = (((result.before - result.afterWebp) / result.before) * 100).toFixed(0);
    console.log(
      `${result.file}: ${(result.before / 1024).toFixed(0)}KB -> webp ${(result.afterWebp / 1024).toFixed(0)}KB / jpg ${(result.afterJpg / 1024).toFixed(0)}KB (-${pct}%)`
    );
  } catch (err) {
    console.error(`FAIL ${path.relative(ASSETS, file)}: ${err.message}`);
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nectar-img-'));
    const tmpIn = path.join(tmpDir, path.basename(file));
    await fs.copyFile(file, tmpIn);
    const input = await fs.readFile(tmpIn);
    const { width, quality } = presetFor(file);
    const image = sharp(input, { failOn: 'none' }).rotate().resize({
      width,
      withoutEnlargement: true,
      fit: 'inside',
    });
    const webpBuf = await image.clone().webp({ quality, effort: 6 }).toBuffer();
    const jpgBuf = await image.clone().jpeg({ quality: Math.max(quality - 2, 55), mozjpeg: true }).toBuffer();
    const base = file.replace(/\.jpe?g$/i, '');
    await writeAtomic(`${base}.webp`, webpBuf);
    await writeAtomic(file, jpgBuf);
    beforeTotal += input.length;
    afterJpgTotal += jpgBuf.length;
    afterWebpTotal += webpBuf.length;
    console.log(`RETRY OK ${path.relative(ASSETS, file)}`);
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

console.log('---');
console.log(
  `TOTAL jpg-in ${(beforeTotal / 1024 / 1024).toFixed(2)}MB -> webp ${(afterWebpTotal / 1024 / 1024).toFixed(2)}MB, jpg ${(afterJpgTotal / 1024 / 1024).toFixed(2)}MB`
);
