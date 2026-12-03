# percent-encoding-ts

Decodes percent-encoded strings according to RFC 3986, handling mixed UTF-8 sequences and malformed escapes.

## Usage

```js
import { decode, encode, isWellFormed } from 'percent-encoding-ts';

decode('hello%20world'); // 'hello world'
decode('caf%C3%A9'); // 'café'
decode('100%'); // '100%' (malformed escape left literal)

encode('hello world'); // 'hello%20world'
encode('café'); // 'caf%C3%A9'

isWellFormed('%20'); // true
isWellFormed('%2'); // false
```

## Why this exists

Most percent-decoding helpers either throw on malformed input or silently drop the offending characters. That makes it hard to process real-world URLs that contain a stray `%` or a truncated escape. This library takes a lossless approach: malformed escapes are preserved as literal `%` characters, so `decode` can round-trip any string that was not validly encoded. The trade-off is that `decode` never throws for malformed escapes; callers who need strict validation should call `isWellFormed` first.

## Edge cases

- Mixed sequences: a literal non-ASCII character followed by a percent escape is encoded to UTF-8 bytes before being combined with the escaped bytes. For example, `'\u00c3%A9'` decodes to `'é'`.
- Invalid UTF-8: decoded bytes that do not form valid UTF-8 are replaced with U+FFFD replacement characters, matching `TextDecoder` with `fatal: false`.
- Malformed escapes: a `%` not followed by two hexadecimal digits is kept as a literal `%`. This means `decode('%ZZ')` returns `'%ZZ'`.
