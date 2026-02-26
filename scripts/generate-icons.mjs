import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const buildDir = join(__dirname, '..', 'build');
const svgPath = join(buildDir, 'icon.svg');

// Read SVG
const svg = readFileSync(svgPath);

// Generate 512x512 PNG (electron-builder auto-generates .icns from this)
await sharp(svg, { density: 300 })
  .resize(512, 512)
  .png()
  .toFile(join(buildDir, 'icon.png'));

console.log('Created build/icon.png (512x512)');

// Generate 256x256 PNG for ICO
const png256 = await sharp(svg, { density: 300 })
  .resize(256, 256)
  .png()
  .toBuffer();

console.log('Created 256x256 buffer for ICO');

// Build ICO file (single 256x256 PNG entry)
// ICO format: header (6 bytes) + directory entry (16 bytes) + PNG data
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);      // reserved
header.writeUInt16LE(1, 2);      // type: 1 = ICO
header.writeUInt16LE(1, 4);      // count: 1 image

const entry = Buffer.alloc(16);
entry.writeUInt8(0, 0);          // width: 0 = 256
entry.writeUInt8(0, 1);          // height: 0 = 256
entry.writeUInt8(0, 2);          // color palette
entry.writeUInt8(0, 3);          // reserved
entry.writeUInt16LE(1, 4);       // color planes
entry.writeUInt16LE(32, 6);      // bits per pixel
entry.writeUInt32LE(png256.length, 8);  // image size
entry.writeUInt32LE(22, 12);     // offset (6 + 16 = 22)

const ico = Buffer.concat([header, entry, png256]);
writeFileSync(join(buildDir, 'icon.ico'), ico);

console.log('Created build/icon.ico (256x256)');
console.log('Done! electron-builder will auto-generate .icns from icon.png on macOS.');
