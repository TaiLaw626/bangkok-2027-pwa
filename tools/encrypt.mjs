// Encrypt the plain PWA page into payload.enc (AES-256-GCM, PBKDF2-SHA256).
// Usage:
//   PWA_PASSWORD='...' node tools/encrypt.mjs [input] [output]
//   node tools/encrypt.mjs            (prompts / reads one line from stdin)
// Defaults: input .plain/index.html, output payload.enc
// The password is never written to disk or printed.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, pbkdf2Sync, createCipheriv, createDecipheriv } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createInterface } from 'node:readline';

const ITERATIONS = 600_000;
const input = process.argv[2] || '.plain/index.html';
const output = process.argv[3] || 'payload.enc';

async function getPassword() {
  if (process.env.PWA_PASSWORD) return process.env.PWA_PASSWORD;
  if (!process.stdin.isTTY) {
    // Piped stdin: read to EOF, first line is the password.
    let data = '';
    for await (const chunk of process.stdin) data += chunk;
    return data.split(/\r?\n/)[0];
  }
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const pw = await new Promise((res) => rl.question('Password: ', res));
  rl.close();
  return pw;
}

const password = await getPassword();
if (!password) { console.error('No password given.'); process.exit(1); }
if (password.length < 12 || /^\d+$/.test(password)) {
  console.error('WARNING: short / numeric-only password is weak against offline brute force ' +
    'of the downloaded payload, even with PBKDF2. A longer passphrase is strongly recommended.');
}

const plain = readFileSync(input);
const gz = gzipSync(plain, { level: 9 });
const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
const cipher = createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update(gz), cipher.final(), cipher.getAuthTag()]);

// Round-trip verify before writing anything.
const decipher = createDecipheriv('aes-256-gcm', key, iv);
decipher.setAuthTag(ct.subarray(ct.length - 16));
const back = gunzipSync(Buffer.concat([
  decipher.update(ct.subarray(0, ct.length - 16)), decipher.final(),
]));
if (!back.equals(plain)) { console.error('Round-trip verify FAILED, nothing written.'); process.exit(1); }

const payload = {
  v: 1,
  kdf: 'PBKDF2-SHA256',
  iterations: ITERATIONS,
  salt: salt.toString('base64'),
  iv: iv.toString('base64'),
  gz: true,
  data: ct.toString('base64'),
};
writeFileSync(output, JSON.stringify(payload));
console.log(`OK: ${input} (${plain.length} B) -> ${output} (${JSON.stringify(payload).length} B), round-trip verified.`);
