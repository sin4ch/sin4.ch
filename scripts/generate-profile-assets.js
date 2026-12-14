const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BRAND = path.join(ROOT, 'assets', 'brand');
const SOURCE_PATH = path.join(BRAND, 'profile-picture.png');

function runMagick(args, input) {
  return execFileSync('magick', args, input ? { input } : undefined);
}

function resize(master, size, format, quality) {
  const args = ['png:-', '-strip', '-resize', `${size}x${size}`];
  if (quality) args.push('-quality', String(quality));
  args.push(`${format}:-`);
  return runMagick(args, master);
}

// ImageMagick stores ICO frames uncompressed, so pack compressed PNG frames into the ICO by hand.
function buildIcon(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach((png, index) => {
    const entry = 6 + 16 * index;
    const size = png.readUInt32BE(16);
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...frames]);
}

function main() {
  const master = runMagick([
    SOURCE_PATH,
    '-alpha', 'set',
    '(', '-size', '1024x1024', 'xc:none', '-fill', 'white', '-draw', 'circle 512,512 512,0', ')',
    '-compose', 'CopyOpacity',
    '-composite',
    '-strip',
    'png:-'
  ]);

  fs.writeFileSync(path.join(BRAND, 'profile-picture.png'), master);
  fs.writeFileSync(path.join(BRAND, 'profile-picture-128.webp'), resize(master, 128, 'webp', 82));
  fs.writeFileSync(path.join(BRAND, 'favicon-16x16.png'), resize(master, 16, 'png'));
  fs.writeFileSync(path.join(BRAND, 'favicon-32x32.png'), resize(master, 32, 'png'));

  fs.writeFileSync(path.join(ROOT, 'favicon.ico'), buildIcon([48, 32, 16].map(size => resize(master, size, 'png'))));
  console.log('Generated circular profile and favicon assets.');
}

if (require.main === module) main();
