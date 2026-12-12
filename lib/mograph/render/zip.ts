// A plain .zip writer: files are stored, not compressed (ProRes does not shrink), so building one costs almost nothing.
// Above 4 GB the archive uses the zip64 fields, which macOS, Windows and unzip all read.

export type ZipEntry = { name: string; blob: Blob; crc: number };

const MAX32 = 0xffffffff;

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});

/** Reads the file once, in chunks, for the checksum every zip entry needs. */
export async function zipEntry(name: string, blob: Blob): Promise<ZipEntry> {
  if (blob.size >= MAX32) throw new Error("The clip is larger than 4 GB");
  let crc = MAX32;
  const reader = blob.stream().getReader();
  for (let r = await reader.read(); !r.done; r = await reader.read())
    for (let i = 0; i < r.value.length; i++) crc = TABLE[(crc ^ r.value[i]) & 255] ^ (crc >>> 8);
  return { name, blob, crc: ~crc >>> 0 };
}

/** Little-endian record: [byte size, value] pairs. */
function record(...fields: [1 | 2 | 4 | 8, number][]) {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 8) view.setBigUint64(at, BigInt(value), true);
    else if (size === 4) view.setUint32(at, value, true);
    else if (size === 2) view.setUint16(at, value, true);
    else view.setUint8(at, value);
    at += size;
  }
  return view.buffer;
}

/** The parts of the archive, in order; pass them to `new Blob()`. */
export function zipParts(entries: ZipEntry[], now = new Date()): (ArrayBuffer | Uint8Array<ArrayBuffer> | Blob)[] {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const files: (ArrayBuffer | Uint8Array<ArrayBuffer> | Blob)[] = [];
  const directory: (ArrayBuffer | Uint8Array<ArrayBuffer>)[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const { name, blob, crc } of entries) {
    const path = new TextEncoder().encode(name);
    const far = offset >= MAX32;
    const extra = far ? record([2, 1], [2, 8], [8, offset]) : new ArrayBuffer(0);
    // flag 0x800: the name is UTF-8; method 0: stored
    const common = (extraSize: number): [1 | 2 | 4 | 8, number][] => [
      [2, far ? 45 : 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, crc], [4, blob.size], [4, blob.size], [2, path.length], [2, extraSize],
    ];
    const local = record([4, 0x04034b50], ...common(0));
    const central = record([4, 0x02014b50], [2, 45], ...common(extra.byteLength), [2, 0], [2, 0], [2, 0], [4, 0], [4, far ? MAX32 : offset]);
    files.push(local, path, blob);
    directory.push(central, path, extra);
    offset += local.byteLength + path.length + blob.size;
    directorySize += central.byteLength + path.length + extra.byteLength;
  }
  const count = entries.length;
  const end: ArrayBuffer[] = [];
  if (offset >= MAX32) {
    end.push(
      record([4, 0x06064b50], [8, 44], [2, 45], [2, 45], [4, 0], [4, 0], [8, count], [8, count], [8, directorySize], [8, offset]),
      record([4, 0x07064b50], [4, 0], [8, offset + directorySize], [4, 1]),
    );
  }
  end.push(record([4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, directorySize], [4, Math.min(offset, MAX32)], [2, 0]));
  return [...files, ...directory, ...end];
}
