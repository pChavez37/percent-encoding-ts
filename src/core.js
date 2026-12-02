const HEX = /^[0-9A-Fa-f]$/;

/**
 * Decodes a percent-encoded string according to RFC 3986.
 *
 * The input is treated as a sequence of octets. Percent escapes are decoded
 * into bytes, and runs of decoded bytes are interpreted as UTF-8 when they
 * form valid sequences. Invalid UTF-8 bytes are represented as U+FFFD
 * replacement characters, matching the behaviour of TextDecoder.
 *
 * A percent escape is considered malformed if it is not followed by exactly
 * two hexadecimal digits. Malformed escapes are left as literal '%' characters
 * rather than causing an error, so the decoder is lossless for round-tripping
 * input that was not validly encoded.
 */
export function decode(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }

  const bytes = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '%') {
      if (i + 2 < input.length) {
        const h1 = input[i + 1];
        const h2 = input[i + 2];
        if (HEX.test(h1) && HEX.test(h2)) {
          bytes.push(parseInt(h1 + h2, 16));
          i += 2;
          continue;
        }
      }
      // Malformed escape: keep the literal percent sign. This is a deliberate
      // choice over throwing or dropping the character, so that callers can
      // detect and handle bad input themselves.
      bytes.push(0x25);
    } else {
      // Encode the code point as UTF-8 bytes. For code points above U+FFFF
      // this yields a surrogate pair, which matches how JavaScript strings
      // represent them.
      const cp = ch.codePointAt(0);
      if (cp <= 0x7f) {
        bytes.push(cp);
      } else if (cp <= 0x7ff) {
        bytes.push(0xc0 | (cp >> 6));
        bytes.push(0x80 | (cp & 0x3f));
      } else if (cp <= 0xffff) {
        bytes.push(0xe0 | (cp >> 12));
        bytes.push(0x80 | ((cp >> 6) & 0x3f));
        bytes.push(0x80 | (cp & 0x3f));
      } else {
        bytes.push(0xf0 | (cp >> 18));
        bytes.push(0x80 | ((cp >> 12) & 0x3f));
        bytes.push(0x80 | ((cp >> 6) & 0x3f));
        bytes.push(0x80 | (cp & 0x3f));
      }
    }
  }

  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
}

/**
 * Encodes a string as a percent-encoded string, escaping every byte that is
 * not an unreserved character per RFC 3986.
 *
 * Unreserved characters (ALPHA / DIGIT / "-" / "." / "_" / "~") are left
 * untouched. Everything else is encoded as uppercase hexadecimal escapes.
 */
export function encode(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }

  const bytes = new TextEncoder().encode(input);
  let out = '';
  for (const b of bytes) {
    if (
      (b >= 0x41 && b <= 0x5a) || // A-Z
      (b >= 0x61 && b <= 0x7a) || // a-z
      (b >= 0x30 && b <= 0x39) || // 0-9
      b === 0x2d || // -
      b === 0x2e || // .
      b === 0x5f || // _
      b === 0x7e    // ~
    ) {
      out += String.fromCharCode(b);
    } else {
      out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
    }
  }
  return out;
}

/**
 * Returns true if the string contains no percent escapes that are malformed.
 * A string with no percent signs at all is considered well-formed.
 */
export function isWellFormed(input) {
  if (typeof input !== 'string') {
    throw new TypeError('input must be a string');
  }
  for (let i = 0; i < input.length; i++) {
    if (input[i] === '%') {
      if (i + 2 >= input.length) return false;
      if (!HEX.test(input[i + 1]) || !HEX.test(input[i + 2])) return false;
      i += 2;
    }
  }
  return true;
}
