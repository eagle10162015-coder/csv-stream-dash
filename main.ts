// CSV Stream Dash — fastest Node 22 aggregator
// Reads /input/<id>.in, writes /output/<id>.out
// For each distinct key: count, sum, min, max of amount. Sorted by ASCII byte order.
// Standard library only. No network.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function processInput(inputPath: string, outputPath: string): void {
  const buf = readFileSync(inputPath);
  const len = buf.length;

  // Parse manually: find commas and LFs, parse amounts by hand
  const stats = new Map<string, { count: number; sum: number; min: number; max: number }>();

  let i = 0;
  while (i < len) {
    // Find the comma (end of key)
    let comma = i;
    while (comma < len && buf[comma] !== 0x2c) comma++;
    if (comma >= len) break;

    // Extract key as string (keys are 1-16 ASCII alphanumeric chars)
    const key = buf.subarray(i, comma).toString("ascii");

    // Find the end of the amount (next LF or end of buffer)
    let nl = comma + 1;
    while (nl < len && buf[nl] !== 0x0a) nl++;

    // Parse amount manually (signed 32-bit integer)
    let amount = 0;
    let negative = false;
    let j = comma + 1;
    if (buf[j] === 0x2d) { negative = true; j++; }
    while (j < nl) {
      amount = amount * 10 + (buf[j] - 0x30);
      j++;
    }
    if (negative) amount = -amount;

    // Aggregate
    const existing = stats.get(key);
    if (existing === undefined) {
      stats.set(key, { count: 1, sum: amount, min: amount, max: amount });
    } else {
      existing.count++;
      existing.sum += amount;
      if (amount < existing.min) existing.min = amount;
      if (amount > existing.max) existing.max = amount;
    }

    i = nl + 1;
  }

  // Sort keys by ASCII byte order (default string sort is code-unit order = ASCII for ASCII strings)
  const keys = Array.from(stats.keys()).sort();

  // Build output
  const lines: string[] = [];
  for (const key of keys) {
    const s = stats.get(key)!;
    lines.push(`${key},${s.count},${s.sum},${s.min},${s.max}`);
  }

  writeFileSync(outputPath, lines.join("\n") + "\n", "ascii");
}

// Run all input files
const inputDir = process.env.MF_INPUT || "/input";
const outputDir = process.env.MF_OUTPUT || "/output";

try {
  const files = readdirSync(inputDir);
  for (const f of files) {
    if (f.endsWith(".in")) {
      const id = f.slice(0, -3);
      processInput(join(inputDir, f), join(outputDir, id + ".out"));
    }
  }
} catch {
  // If /input doesn't exist, nothing to do
}
