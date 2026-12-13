/**
 * A small, fast plugin reader for record types the main scan (esp-reader.mjs) does not collect.
 *
 * It walks a plugin's top-level groups and opens only the ones for the wanted record types, so a
 * full load order is read in seconds. Compressed records are inflated. Each record comes back as
 * { type, formId, identity, edid, flags, subs: [{ type, data }] } with form IDs resolved to the
 * global `plugin|baseId` identity used elsewhere in the importer (see formid.mjs).
 */
import { closeSync, openSync, readSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { parseMasters, resolveFormIdentity } from "./formid.mjs";

const HEADER = 24;
const COMPRESSED = 0x00040000;
/** TES4 header flag: the plugin's names are string table ids, not text. */
export const LOCALIZED = 0x00000080;

function read(fd, length, position) {
  const buffer = Buffer.alloc(length);
  const got = readSync(fd, buffer, 0, length, position);
  return got === length ? buffer : buffer.subarray(0, got);
}

/** Subrecords of a record's data, honouring XXXX (a following subrecord larger than 64 KiB). */
export function parseSubrecords(data) {
  const subs = [];
  let at = 0;
  let bigSize = null;
  while (at + 6 <= data.length) {
    const type = data.toString("ascii", at, at + 4);
    let size = data.readUInt16LE(at + 4);
    at += 6;
    if (type === "XXXX") {
      bigSize = data.readUInt32LE(at);
      at += size;
      continue;
    }
    if (bigSize != null) {
      size = bigSize;
      bigSize = null;
    }
    subs.push({ type, data: data.subarray(at, at + size) });
    at += size;
  }
  return subs;
}

/** A zero-terminated string subrecord. */
export const zstring = (data) => {
  if (!data) return "";
  const end = data.indexOf(0);
  return data.toString("utf8", 0, end === -1 ? data.length : end);
};

/**
 * Read every record of the given types from one plugin.
 * Returns { masters, localized, records }.
 */
export function readRawRecords(path, types, pluginName) {
  const wanted = new Set(types);
  const owner = pluginName.toLowerCase();
  const fd = openSync(path, "r");
  try {
    const head = read(fd, HEADER, 0);
    if (head.length < HEADER || head.toString("ascii", 0, 4) !== "TES4") return { masters: [], localized: false, records: [] };
    const tes4Size = head.readUInt32LE(4);
    const tes4 = read(fd, HEADER + tes4Size, 0);
    const masters = parseMasters(tes4);
    const localized = (head.readUInt32LE(8) & LOCALIZED) !== 0;
    const records = [];

    const walk = (start, end) => {
      let at = start;
      while (at + HEADER <= end) {
        const h = read(fd, HEADER, at);
        if (h.length < HEADER) return;
        const type = h.toString("ascii", 0, 4);
        const size = h.readUInt32LE(4);
        if (type === "GRUP") {
          const label = h.toString("ascii", 8, 12);
          const groupType = h.readInt32LE(12);
          // Top-level groups are labelled with their record type: skip the unwanted ones whole.
          if (groupType !== 0 || wanted.has(label)) walk(at + HEADER, at + size);
          at += size;
          continue;
        }
        if (wanted.has(type)) {
          const flags = h.readUInt32LE(8);
          const formId = h.readUInt32LE(12);
          let data = read(fd, size, at + HEADER);
          if (flags & COMPRESSED) {
            try {
              data = inflateSync(data.subarray(4));
            } catch {
              data = null;
            }
          }
          if (data) {
            const subs = parseSubrecords(data);
            records.push({
              type,
              formId,
              identity: resolveFormIdentity(owner, masters, formId),
              edid: zstring(subs.find((s) => s.type === "EDID")?.data),
              flags,
              plugin: pluginName,
              localized,
              masters,
              subs,
            });
          }
        }
        at += HEADER + size;
      }
    };

    walk(HEADER + tes4Size, Infinity);
    return { masters, localized, records };
  } finally {
    closeSync(fd);
  }
}

/** Resolve a form id found inside a record of `record.plugin` to its global identity. */
export const refIdentity = (record, rawFormId) => resolveFormIdentity(record.plugin.toLowerCase(), record.masters, rawFormId);

/**
 * Read the wanted types across a load order (array of { pluginName, path }, first to last).
 * The last plugin to touch a record wins, as in the game. Returns Map<identity, record>.
 */
export function collectRawRecords(plugins, types, onPlugin) {
  const byIdentity = new Map();
  for (const plugin of plugins) {
    let records = [];
    try {
      ({ records } = readRawRecords(plugin.path, types, plugin.pluginName));
    } catch {
      // An unreadable plugin is skipped, as in the main scan.
    }
    for (const r of records) {
      // Deleted records keep only a header.
      if (r.flags & 0x20) byIdentity.delete(r.identity);
      else byIdentity.set(r.identity, r);
    }
    onPlugin?.(plugin, records.length);
  }
  return byIdentity;
}
