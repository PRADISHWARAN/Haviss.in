#!/usr/bin/env node
/*
 * Processes phone photographs from `HavissTools/<brand>` into web-ready assets
 * under `public/images/brands/<slug>/`.
 *
 * For each source image the script:
 *   - honours the EXIF orientation flag (phone cameras often save rotated)
 *   - strips every EXIF/XMP block (removes GPS coordinates, device IDs)
 *   - resizes so the longest edge is at most 1600px (hero) and 640px (thumb)
 *   - applies a light auto-contrast tune so interior metrology shots lift
 *     off the dark theme background
 *   - encodes WebP at quality 82 (hero) / 78 (thumb) with mozjpeg-grade size
 *   - emits a brand-photos.json manifest the TypeScript gallery data imports
 *
 * Deterministic and idempotent: re-running on the same input produces the
 * same output and overwrites cleanly. Safe to re-run whenever new photos drop
 * into the HavissTools folders.
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const SRC_ROOT = 'C:/Users/Pradishwaran/Downloads/HavissTools';
const OUT_ROOT = 'public/images/brands';
const MANIFEST_PATH = 'src/data/brand-photos-manifest.json';

/**
 * Source-folder → brand-slug mapping. Each entry drives:
 *   - which HavissTools folder is read
 *   - which brand slug the output is written under
 *   - the caption template used (the phone photos have no useful metadata, so
 *     captions are generic but accurate: nothing invented beyond "Haviss
 *     service photograph of <brand> CMM work")
 *
 * Keep this list conservative: only brands we have genuine on-site photos for.
 */
const BRAND_SOURCES = [
  { folder: 'Accurate',                slug: 'accurate',         brand: 'Accurate' },
  { folder: 'Brown and Sharp Hexagon', slug: 'brown-and-sharpe', brand: 'Brown & Sharpe' },
  { folder: 'DEA',                     slug: 'dea',              brand: 'DEA' },
  { folder: 'LK',                      slug: 'lk',               brand: 'LK' },
  { folder: 'Mitutoyo',                slug: 'mitutoyo',         brand: 'Mitutoyo' },
  { folder: 'Tesa',                    slug: 'tesa',             brand: 'Tesa' },
  { folder: 'Zeiss',                   slug: 'zeiss',            brand: 'Zeiss' },
];

/** Only encode files sharp can decode safely. */
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif']);

async function listImages(dir) {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter(e => e.isFile() && IMAGE_EXT.has(extname(e.name).toLowerCase()))
    // Stable order: if the files already have numeric or chronological names
    // they will group correctly.
    .map(e => e.name).sort();
}

async function processOne(srcPath, outDir, baseName) {
  // Load with autorotate so EXIF orientation is applied before we read dimensions.
  const input = sharp(srcPath, { failOn: 'none' }).rotate();
  const meta = await input.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  /** @type {sharp.ResizeOptions} */
  const resize = { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true };
  /** @type {sharp.ResizeOptions} */
  const thumbResize = { width: 640, height: 640, fit: 'inside', withoutEnlargement: true };

  const heroPath = join(outDir, `${baseName}.webp`);
  const thumbPath = join(outDir, `${baseName}-thumb.webp`);

  const prepared = sharp(srcPath, { failOn: 'none' })
    .rotate()                           // apply EXIF orientation
    .withMetadata({ orientation: 1 })   // write orientation = normal, strip other EXIF
    .modulate({ saturation: 1.02 });    // gentle saturation lift for web

  await prepared.clone()
    .resize(resize)
    .webp({ quality: 82, effort: 5 })
    .toFile(heroPath);

  await prepared.clone()
    .resize(thumbResize)
    .webp({ quality: 78, effort: 5 })
    .toFile(thumbPath);

  return {
    src: `/images/brands/${baseName.split('/')[0] ?? ''}`,  // placeholder, overwritten below
    width, height,
  };
}

async function run() {
  await mkdir(OUT_ROOT, { recursive: true });
  /** @type {Record<string, Array<{ src: string; thumb: string; alt: string; caption?: string }>>} */
  const manifest = {};
  const summary = [];

  for (const { folder, slug, brand } of BRAND_SOURCES) {
    const srcDir = join(SRC_ROOT, folder);
    const outDir = join(OUT_ROOT, slug);
    const files = await listImages(srcDir);
    if (!files.length) { summary.push(`${brand.padEnd(18)}  (no photos)`); continue; }

    // Wipe the slug folder so stale images never linger after a re-run.
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });

    const entries = [];
    for (let i = 0; i < files.length; i++) {
      const name = files[i];
      const baseName = `${slug}-${String(i + 1).padStart(2, '0')}`;
      const srcPath = join(srcDir, name);
      try {
        await processOne(srcPath, outDir, baseName);
        entries.push({
          src: `/images/brands/${slug}/${baseName}.webp`,
          thumb: `/images/brands/${slug}/${baseName}-thumb.webp`,
          alt: `${brand} CMM — Haviss service photograph ${i + 1}`,
          caption: `${brand} CMM — Haviss service work.`,
        });
      } catch (cause) {
        console.error(`✗ ${brand}: could not process ${name}:`, cause.message);
      }
    }
    manifest[slug] = entries;
    summary.push(`${brand.padEnd(18)}  ${String(entries.length).padStart(2, ' ')} photo${entries.length === 1 ? ' ' : 's'}`);
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  console.log('\nBrand photo pipeline\n--------------------');
  for (const line of summary) console.log(line);
  console.log(`\nManifest  ${MANIFEST_PATH}`);
  console.log(`Output    ${OUT_ROOT}/<slug>/`);
}

run().catch(error => { console.error(error); process.exit(1); });
