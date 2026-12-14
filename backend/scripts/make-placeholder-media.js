// Creates the website seed images in backend/public-media/ when they are missing.
// The test data (mediafiles) lists 6 PNG files with exact sizes; the images are git-ignored, so a fresh
// clone does not have them. This writes small valid PNG placeholders with EXACTLY the listed byte size.
// Files that already exist are never touched (real images stay). Usage (inside backend/): node scripts/make-placeholder-media.js
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function png(totalBytes) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0); // width
  ihdr.writeUInt32BE(1, 4); // height
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bit RGB
  const base = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(Buffer.from([0, 30, 58, 95]))), // one dark-blue pixel
  ]);
  const end = chunk("IEND", Buffer.alloc(0));
  const padLen = totalBytes - base.length - end.length - 12; // a tEXt chunk adds 12 bytes of overhead
  if (padLen < 0) throw new Error(`Cannot build a PNG of ${totalBytes} bytes`);
  const text = Buffer.concat([Buffer.from("Comment\0", "latin1"), Buffer.alloc(Math.max(padLen - 8, 0), 0x20)]);
  // tEXt data must be at least the keyword + NUL (8 bytes): padLen >= 8 holds for every size we use
  return Buffer.concat([base, chunk("tEXt", text.subarray(0, padLen)), end]);
}

const dataFile = path.join(__dirname, "..", "..", "database", "atlas-data", "21_mediafiles.json");
const outDir = path.join(__dirname, "..", "public-media");
fs.mkdirSync(outDir, { recursive: true });
let made = 0;
for (const m of JSON.parse(fs.readFileSync(dataFile, "utf8"))) {
  const target = path.join(outDir, m.fileName);
  if (fs.existsSync(target)) continue;
  fs.writeFileSync(target, png(m.sizeBytes));
  made += 1;
}
console.log(made ? `Created ${made} placeholder image(s) in public-media/` : "public-media/ already has every image");
