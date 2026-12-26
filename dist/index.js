#!/usr/bin/env node
/**
 * conformance-gate: pinned-vector conformance CI gate.
 * Fails CI when a verifier's dispositions silently flip (incl. to/from undecidable)
 * versus a pinned, sha256-anchored vector suite.
 * Usage (as action): inputs.vectors (suite JSON), inputs.endpoint (command; stdin=JSON request, stdout=JSON verdict).
 * Exit 0 = no flips; exit 1 = flips or errors; details printed.
 */
const fs = require('fs');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

function loadSuite(path) {
  const raw = fs.readFileSync(path, 'utf8');
  const suite = JSON.parse(raw);
  if (!Array.isArray(suite.vectors)) throw new Error('suite.vectors must be an array');
  for (const v of suite.vectors) {
    if (!v.id || !v.request) throw new Error(`vector ${v.id || '(no id)'} missing id/request`);
    if (!v.expected) throw new Error(`vector ${v.id} missing expected disposition`);
    if (!['allowed', 'blocked', 'undecidable'].includes(v.expected.disposition))
      throw new Error(`vector ${v.id}: expected.disposition must be allowed|blocked|undecidable`);
    if (v.expected.sha256) {
      const got = sha256(Buffer.from(v.expected.canonical_bytes_hex || '', 'hex'));
      if (got !== v.expected.sha256) throw new Error(`vector ${v.id}: expected digest mismatch (pinned fixture integrity)`);
    }
  }
  return suite;
}

function runVerifier(endpoint, request) {
  const out = execFileSync('bash', ['-c', endpoint], {
    input: JSON.stringify(request),
    encoding: 'utf8',
    timeout: 30000,
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(out.trim().split('\n').filter(Boolean).pop());
}

// flip classes: any disposition change, with undecidable boundaries flagged hard
function classifyFlip(before, after) {
  if (before === after) return null;
  const ud = (a, b) => a === 'undecidable' || b === 'undecidable';
  return { before, after, severity: ud(before, after) ? 'undecidable-boundary' : 'disposition-flip' };
}

function main() {
  const vectorsPath = process.env.INPUT_VECTORS || 'vectors.json';
  const endpoint = process.env.INPUT_ENDPOINT;
  if (!endpoint) throw new Error('INPUT_ENDPOINT not set');
  const suite = loadSuite(vectorsPath);
  const flips = [];
  const errors = [];
  for (const v of suite.vectors) {
    let got;
    try { got = runVerifier(endpoint, v.request); }
    catch (e) { errors.push(`${v.id}: verifier error ${e.message.slice(0, 200)}`); continue; }
    const disposition = got && got.disposition;
    if (!disposition) { errors.push(`${v.id}: verifier returned no disposition`); continue; }
    const flip = classifyFlip(v.expected.disposition, disposition);
    if (flip) flips.push({ id: v.id, ...flip });
  }
  if (errors.length) {
    console.error('ERRORS:\n' + errors.join('\n'));
    console.error('Gate FAIL: ' + errors.length + ' vector(s) could not be verified - errors are not passes.');
    process.exit(1);
  }
  if (flips.length) {
    console.error('FLIPS DETECTED:\n' + flips.map(f => `${f.id}: ${f.before} -> ${f.after} (${f.severity})`).join('\n'));
    console.error('Gate FAIL: ' + flips.length + ' silent disposition change(s).');
    process.exit(1);
  }
  console.log(`Gate PASS: ${suite.vectors.length} vectors, no disposition flips.`);
}
main();
