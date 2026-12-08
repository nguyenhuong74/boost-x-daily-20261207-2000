// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261207-2000). Runs on Node 22 with the standard library only.
//
// What it does: it takes POSTS.json from the bot directory, checks that the
// file is well formed and that every entry in it looks like a real X post
// address, and then hands an untouched copy over to the output directory.
// The posts themselves are the entry; this program only delivers the list.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Where the repository lives inside the grader, and where the result goes.
// Local runs can point these somewhere else with environment variables.
const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const sourcePath = join(botDir, 'POSTS.json');
const targetPath = join(outputDir, 'POSTS.json');

// An X post address: https://x.com/<handle>/status/<digits>
const postUrl = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

// Read the list.
let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`could not read ${sourcePath}: ${(err as Error).message}`);
}

// It has to be valid JSON, an object, with a "posts" array in it.
let data: unknown;
try {
  data = JSON.parse(raw!.toString('utf8'));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof data !== 'object' || data === null || Array.isArray(data)) {
  fail('POSTS.json must be a JSON object with a "posts" array');
}

const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must contain a "posts" array');
}

// Between one and four posts, each one a distinct, well-formed X address.
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must list 1 to 4 URLs, found ${posts.length}`);
}

const seen = new Set<string>();
for (const entry of posts) {
  if (typeof entry !== 'string' || !postUrl.test(entry)) {
    fail(`not a valid X post URL: ${JSON.stringify(entry)}`);
  }
  if (seen.has(entry)) {
    fail(`duplicate post URL: ${entry}`);
  }
  seen.add(entry);
}

// Everything checks out: copy the file over exactly as it is.
try {
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(sourcePath, targetPath);
  // Read the written file back and confirm it is byte-for-byte identical
  // to the source, so a partial or corrupted copy cannot pass silently.
  const written = readFileSync(targetPath);
  if (!written.equals(raw)) {
    fail(`written file ${targetPath} differs from ${sourcePath}`);
  }
} catch (err) {
  fail(`could not write ${targetPath}: ${(err as Error).message}`);
}

console.log(`Wrote ${posts.length} post URL(s) to ${targetPath}`);
