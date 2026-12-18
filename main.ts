// Alibi — Late, But Believable
// Writes one App Store listing for a late-excuse app to /output/entry.txt.
// The listing text is fixed: the run is fully deterministic.

import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const LISTING = [
  "Alibi — Late, But Believable. Running 23 minutes behind? Alibi writes the excuse your boss will buy, matched to your commute, calendar, and how late you are.",
  "• Believability slider: mild delay to full saga",
  "• Never repeats an excuse to the same boss",
  "• Calendar-aware: no traffic stories on WFH days",
  'Try: "A goose held my bus hostage for 11 minutes." Or: "My elevator let one man move 14 office chairs." Download Alibi — arrive with a story, not an apology.',
].join("\n");

const OUTPUT_DIR = process.env.OUTPUT_DIR ?? "/output";
const ENTRY_PATH = join(OUTPUT_DIR, "entry.txt");

// Gate: UTF-8 text, 1-500 characters, not only whitespace.
function validateGate(text: string): void {
  const chars = [...text].length;
  if (chars < 1 || chars > 500) {
    throw new Error(`entry must be 1-500 characters, got ${chars}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  // Round-trip through UTF-8 to prove the text encodes cleanly.
  const roundTrip = Buffer.from(text, "utf8").toString("utf8");
  if (roundTrip !== text) {
    throw new Error("entry is not clean UTF-8");
  }
}

function main(): void {
  validateGate(LISTING);
  if (!existsSync(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  // Clear the CONTENTS of the output dir only — never the dir itself,
  // which is a grader mount point.
  for (const name of readdirSync(OUTPUT_DIR)) {
    rmSync(join(OUTPUT_DIR, name), { recursive: true, force: true });
  }
  writeFileSync(ENTRY_PATH, LISTING, { encoding: "utf8", mode: 0o644 });
  // writeFileSync's mode is masked by umask; set 0644 explicitly so the
  // grader can always read the entry.
  chmodSync(ENTRY_PATH, 0o644);

  // Read the file back and verify it byte for byte against the listing,
  // so a partial or corrupted write fails loudly instead of silently.
  const expected = Buffer.from(LISTING, "utf8");
  const actual = readFileSync(ENTRY_PATH);
  if (!actual.equals(expected)) {
    throw new Error(
      `read-back mismatch: wrote ${expected.length} bytes, read ${actual.length}`,
    );
  }
  validateGate(actual.toString("utf8"));
  console.log(
    `wrote ${[...LISTING].length} characters (${expected.length} bytes) to ${ENTRY_PATH}, read-back verified`,
  );
}

main();
