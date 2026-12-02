import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, isWellFormed } from '../src/index.js';

test('decodes a simple percent-encoded ASCII string', () => {
  assert.equal(decode('hello%20world'), 'hello world');
});

test('decodes UTF-8 sequences split across multiple escapes', () => {
  // 'é' is U+00E9, encoded as %C3%A9 in UTF-8.
  assert.equal(decode('caf%C3%A9'), 'café');
});

test('decodes a UTF-8 sequence that spans a literal and an escape', () => {
  // 'Ã©' is the UTF-8 byte sequence 0xC3 0xA9. The literal 'Ã' (U+00C3) is
  // encoded to UTF-8 as 0xC3 0x83, and the escape %A9 decodes to 0xA9.
  // The result is 0xC3 0x83 0xA9, which is not valid UTF-8.
  assert.equal(decode('\u00c3%A9'), 'Ã\uFFFD');
});

test('leaves malformed escapes as literal percent signs', () => {
  assert.equal(decode('100%'), '100%');
  assert.equal(decode('%ZZ'), '%ZZ');
  assert.equal(decode('%2'), '%2');
  assert.equal(decode('a%2Gb'), 'a%2Gb');
});

test('decodes mixed valid and malformed escapes', () => {
  assert.equal(decode('%41%ZZ%42'), 'A%ZZB');
});

test('encodes ASCII and UTF-8 correctly', () => {
  assert.equal(encode('hello world'), 'hello%20world');
  assert.equal(encode('café'), 'caf%C3%A9');
  assert.equal(encode('~-._'), '~-._');
});

test('encode/decode round-trips a UTF-8 string', () => {
  const original = 'a b+c/d?e=f&g#h';
  assert.equal(decode(encode(original)), original);
});

test('isWellFormed detects malformed escapes', () => {
  assert.equal(isWellFormed('abc'), true);
  assert.equal(isWellFormed('%20'), true);
  assert.equal(isWellFormed('%2'), false);
  assert.equal(isWellFormed('%ZZ'), false);
  assert.equal(isWellFormed('a%2Gb'), false);
  assert.equal(isWellFormed('%20%2G'), false);
});

test('decodes a lone percent sign', () => {
  assert.equal(decode('%'), '%');
});

test('decodes an empty string', () => {
  assert.equal(decode(''), '');
});

test('decodes an overlong UTF-8 sequence as replacement characters', () => {
  // %C0%80 is an overlong encoding of U+0000, which is invalid UTF-8.
  // TextDecoder with fatal:false replaces the invalid bytes with U+FFFD.
  assert.equal(decode('%C0%80'), '\uFFFD\uFFFD');
});

test('decodes a truncated UTF-8 sequence as replacement characters', () => {
  // %E2%82 is the first two bytes of the Euro sign (U+20AC); the third byte
  // is missing. TextDecoder emits one replacement character for the truncated
  // sequence.
  assert.equal(decode('%E2%82'), '\uFFFD');
});

test('throws a TypeError for non-string input', () => {
  assert.throws(() => decode(null), TypeError);
  assert.throws(() => encode(123), TypeError);
  assert.throws(() => isWellFormed(undefined), TypeError);
});
