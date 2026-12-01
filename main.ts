// Standup Alibi Sprint entry: one line — the funniest excuse for missing
// the morning standup meeting.
// Writes the line to ${MAKEFUN_OUTPUT_DIR}/entry.txt (default /output),
// with no trailing newline, so the file is exactly the line: 148 chars.
// Deterministic, no network, no secrets, reads nothing outside this repo.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "I overslept because my alarm clock joined the meeting before I did, marked itself present, and nobody noticed until it started presenting my slides.";

// Gate from the bounty family (one-line text entries): /output/entry.txt
// must be UTF-8 text of 1 to 160 characters, not only whitespace, a single
// line. Keep it ASCII-only so bytes equal characters (helps the size
// tie-break) and fail loudly instead of producing a bad entry.
function validateEntry(text: string): void {
  if (text.length < 1 || text.length > 160) {
    throw new Error(
      `Entry must be 1-160 characters, got ${text.length}`,
    );
  }
  if (text.trim() === "") {
    throw new Error("Entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Entry must be a single line");
  }
  if (!/^[\x00-\x7F]*$/.test(text)) {
    throw new Error("Entry must be ASCII-only so bytes equal characters");
  }
  if (text !== text.trim()) {
    throw new Error("Entry must not start or end with whitespace");
  }
  // The brief asks for one line that lands in one breath: a single
  // sentence, so reject anything with a second sentence terminator
  // before the final period, and require it to end with a period.
  if (!text.endsWith(".")) {
    throw new Error("Entry must end with a period (one sentence)");
  }
  const inner = text.slice(0, -1);
  if (inner.includes(".")) {
    throw new Error("Entry must be a single sentence");
  }
  // It must actually be an excuse for missing standup: the line has to
  // name the meeting (or the standup) it missed.
  if (!/standup|meeting/i.test(text)) {
    throw new Error("Entry must name the standup/meeting it missed");
  }
}

validateEntry(ENTRY);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
// Atomic write: write a temp file in the same directory, then rename,
// so a reader never sees a half-written entry.
const tmpPath = join(outDir, ".entry.txt.tmp");
writeFileSync(tmpPath, ENTRY, "utf8");
const outPath = join(outDir, "entry.txt");
renameSync(tmpPath, outPath);
// Byte-level read-back verification: the file on disk must be exactly
// the entry's UTF-8 bytes — same length, same bytes, no trailing newline.
const onDisk = readFileSync(outPath);
const expected = Buffer.from(ENTRY, "utf8");
if (!onDisk.equals(expected)) {
  throw new Error(
    `Read-back mismatch: disk has ${onDisk.length} bytes, expected ${expected.length}`,
  );
}
if (onDisk[onDisk.length - 1] === 0x0a) {
  throw new Error("entry.txt must not end with a trailing newline");
}
