/**
 * Read files out of Skyrim BSA archives: version 105 (Special Edition, LZ4 frames) and 104
 * (Legendary Edition, zlib). Only the directory is read when an archive is opened; a file's bytes
 * are read when asked for.
 */
import { closeSync, openSync, readSync } from "node:fs";
import { inflateSync } from "node:zlib";

const INCLUDE_DIR_NAMES = 0x1;
const INCLUDE_FILE_NAMES = 0x2;
const COMPRESSED_BY_DEFAULT = 0x4;
const EMBED_FILE_NAMES = 0x100;
const SIZE_COMPRESSION_TOGGLE = 0x40000000;

/** A normalised data path: lower case, backslashes, no leading slash. A record's model path is under
 * meshes\, but some already start with it (Taliesin's dagger, "Meshes\actors\..."): the game reads
 * those once, so a doubled meshes\ or textures\ is dropped. */
export const normPath = (p) =>
  p.replace(/\//g, "\\").replace(/^\\+/, "").toLowerCase().replace(/^(meshes|textures)\\\1\\/, "$1\\");

function readAt(fd, position, length) {
  const buf = Buffer.alloc(length);
  let done = 0;
  while (done < length) {
    const n = readSync(fd, buf, done, length - done, position + done);
    if (n === 0) break;
    done += n;
  }
  return buf;
}

/** Decode an LZ4 frame (the format SSE archives use) into a buffer of `size` bytes. */
export function lz4Frame(src, size) {
  if (src.readUInt32LE(0) !== 0x184d2204) throw new Error("not an LZ4 frame");
  const flg = src[4];
  let i = 6 + (flg & 0x08 ? 8 : 0) + 1; // FLG, BD, optional content size, header checksum
  const blockChecksum = flg & 0x10;
  const out = Buffer.alloc(size);
  let o = 0;
  for (;;) {
    const word = src.readUInt32LE(i);
    i += 4;
    if (word === 0) break;
    const len = word & 0x7fffffff;
    if (word & 0x80000000) {
      src.copy(out, o, i, i + len);
      o += len;
    } else {
      o = lz4Block(src, i, i + len, out, o);
    }
    i += len + (blockChecksum ? 4 : 0);
  }
  return out;
}

function lz4Block(src, i, end, out, o) {
  while (i < end) {
    const token = src[i++];
    let lit = token >> 4;
    if (lit === 15) {
      let b;
      do lit += b = src[i++];
      while (b === 255);
    }
    src.copy(out, o, i, i + lit);
    i += lit;
    o += lit;
    if (i >= end) break;
    const offset = src[i] | (src[i + 1] << 8);
    i += 2;
    let match = token & 15;
    if (match === 15) {
      let b;
      do match += b = src[i++];
      while (b === 255);
    }
    match += 4;
    let from = o - offset;
    // Byte by byte: a match may overlap the bytes it is producing.
    for (let k = 0; k < match; k++) out[o++] = out[from++];
  }
  return o;
}

export class Bsa {
  constructor(path) {
    this.path = path;
    this.files = new Map(); // normalised path -> { offset, size, compressed }
    const fd = openSync(path, "r");
    try {
      this.#readDirectory(fd);
    } finally {
      closeSync(fd);
    }
  }

  #readDirectory(fd) {
    const header = readAt(fd, 0, 36);
    if (header.toString("latin1", 0, 4) !== "BSA\0") throw new Error(`not a BSA: ${this.path}`);
    this.version = header.readUInt32LE(4);
    if (this.version !== 104 && this.version !== 105) throw new Error(`BSA version ${this.version}: ${this.path}`);
    const flags = header.readUInt32LE(12);
    const folderCount = header.readUInt32LE(16);
    const fileCount = header.readUInt32LE(20);
    const folderNamesLength = header.readUInt32LE(24);
    const fileNamesLength = header.readUInt32LE(28);
    if (!(flags & INCLUDE_DIR_NAMES) || !(flags & INCLUDE_FILE_NAMES)) {
      throw new Error(`BSA without names: ${this.path}`);
    }
    this.flags = flags;

    const folderRecordSize = this.version === 105 ? 24 : 16;
    const counts = [];
    const folderRecords = readAt(fd, 36, folderCount * folderRecordSize);
    for (let f = 0; f < folderCount; f++) counts.push(folderRecords.readUInt32LE(f * folderRecordSize + 8));

    // Folder name + file records for each folder, then the file name block.
    const blockStart = 36 + folderCount * folderRecordSize;
    const blockLength = folderCount + folderNamesLength + fileCount * 16;
    const block = readAt(fd, blockStart, blockLength + fileNamesLength);
    let p = 0;
    const entries = [];
    for (let f = 0; f < folderCount; f++) {
      const nameLength = block[p++];
      const folder = block.toString("latin1", p, p + nameLength - 1);
      p += nameLength;
      for (let k = 0; k < counts[f]; k++) {
        const size = block.readUInt32LE(p + 8);
        const offset = block.readUInt32LE(p + 12);
        entries.push({ folder, size, offset });
        p += 16;
      }
    }
    for (const entry of entries) {
      const end = block.indexOf(0, p);
      const name = block.toString("latin1", p, end);
      p = end + 1;
      const compressed = Boolean(flags & COMPRESSED_BY_DEFAULT) !== Boolean(entry.size & SIZE_COMPRESSION_TOGGLE);
      this.files.set(normPath(`${entry.folder}\\${name}`), {
        offset: entry.offset,
        size: entry.size & ~SIZE_COMPRESSION_TOGGLE,
        compressed,
      });
    }
  }

  has(path) {
    return this.files.has(normPath(path));
  }

  read(path) {
    const entry = this.files.get(normPath(path));
    if (!entry) return null;
    const fd = openSync(this.path, "r");
    try {
      let { offset, size } = entry;
      if (this.flags & EMBED_FILE_NAMES) {
        const n = readAt(fd, offset, 1)[0];
        offset += n + 1;
        size -= n + 1;
      }
      const raw = readAt(fd, offset, size);
      if (!entry.compressed) return raw;
      const original = raw.readUInt32LE(0);
      const body = raw.subarray(4);
      return this.version === 105 ? lz4Frame(body, original) : inflateSync(body);
    } finally {
      closeSync(fd);
    }
  }
}
