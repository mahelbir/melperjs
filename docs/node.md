# Node.js Functions

Node-only utilities exported from `melperjs/node`. They rely on Node modules (`crypto`, `fs`, `child_process`, `os`) and do not run in a browser.

## Cryptographic Random (CSPRNG)

All `secureRandom*` helpers use Node's `crypto` module (`crypto.randomInt`, `crypto.randomBytes`, `crypto.randomUUID`). Use them for session tokens, API keys, nonces and anything security-sensitive; the `random*` family in [General Functions](general.md) is the faster, non-secure counterpart.

### secureRandomBoolean()

Returns a cryptographically random `true` or `false` with uniform probability.

- **Returns:** `Boolean`.

### secureRandomString(length, {numbers = true, uppercase = false} = {})

Generates a cryptographically random string of lowercase letters, plus the character sets the options add.

- **Parameters:**
    - `length` (Number): Output length.
    - `options.numbers` (Boolean): Include digits `0-9`. Default `true`.
    - `options.uppercase` (Boolean): Include uppercase letters. Default `false`.
- **Returns:** Random string.
- **Throws:** `RangeError` when `length` is not a non-negative safe integer.

### secureRandomHex(length)

Generates a cryptographically random hexadecimal string.

- **Parameters:**
    - `length` (Number): Output length.
- **Returns:** Hex string of the requested length.
- **Throws:** `RangeError` when `length` is not a non-negative safe integer.

### secureRandomInteger(min, max)

Returns a cryptographically random integer in `[min, max)`.

- **Parameters:**
    - `min` (Number): Inclusive lower bound, or `max` when called with one argument.
    - `max` (Number): Exclusive upper bound.
- **Returns:** Integer in `[min, max)`.
- **Throws:** `TypeError` when a bound is not a safe integer, and `RangeError` when `max <= min` or the range is `2^48` or wider.

### secureRandomFloat(min, max)

Returns a cryptographically random floating-point number in `[min, max)`.

- **Parameters:**
    - `min` (Number): Inclusive lower bound, or `max` when called with one argument.
    - `max` (Number): Exclusive upper bound.
- **Returns:** Number in `[min, max)`.
- **Throws:** `TypeError` when a bound is not a finite number, and `RangeError` when `max <= min`.

### secureRandomUuid({useDashes = true} = {})

Generates a cryptographically random UUID v4 string.

- **Parameters:**
    - `options.useDashes` (Boolean): When `false`, dashes are stripped.
- **Returns:** UUID string.

### secureRandomWeighted(weights)

Picks a cryptographically random key from `weights` with probability proportional to its weight.

- **Parameters:**
    - `weights` (Object): Map of key → non-negative weight; fractions such as `0.3` work.
- **Returns:** Selected key, or `undefined` for empty or nullish input.
- **Throws:** `RangeError` when the total of the weights is not a positive finite number.

### secureRandomElement(collection)

Picks a cryptographically random value from an array or from an object's own enumerable values.

- **Parameters:**
    - `collection` (Array|Object): Source collection.
- **Returns:** A random value, or `undefined` for empty or nullish input.

## Hashing

### hash(algorithm, hashInput, length)

Computes a hex digest using any algorithm supported by Node's `crypto.createHash`.

- **Parameters:**
    - `algorithm` (String): e.g., `"sha1"`, `"sha256"`, `"md5"`.
    - `hashInput` (String|Buffer|Uint8Array): Input to hash.
    - `length` (Number): Leading hex characters to keep. `null` or omitted keeps the full digest.
- **Returns:** Hex digest, cut to `length` characters when given.
- **Throws:** `RangeError` when `length` is given but is not a positive integer.

### md5(hashInput, length)

Shortcut for `hash("md5", hashInput, length)`.

- **Returns:** 32-char hex MD5 digest, or its first `length` characters.

### sha256(hashInput, length)

Shortcut for `hash("sha256", hashInput, length)`.

- **Returns:** 64-char hex SHA-256 digest, or its first `length` characters.

### isSameSecret(presented, expected)

Compares the SHA-256 digests of two secrets with `crypto.timingSafeEqual`. Strings use UTF-8.

- **Parameters:**
    - `presented` (`unknown`): Input to check. Only a string, `Buffer` or `Uint8Array` can match.
    - `expected` (String|Buffer|Uint8Array): Reference secret.
- **Returns:** `true` if the digests match. Invalid input on either side returns `false`.

## Encoding

### encodeBase64(rawInput, {urlSafe = false} = {})

Encodes input to Base64.

- **Parameters:**
    - `rawInput` (String|Buffer|Uint8Array): Input to encode; a string is read as UTF-8.
    - `options.urlSafe` (Boolean): Use the URL-safe alphabet (`-` and `_`) without `=` padding. Default `false`.
- **Returns:** Base64 string.

### decodeBase64(base64Input, encoding = "utf8", {throwOnError = true} = {})

Decodes Base64 input to a string using the given output encoding.

- **Parameters:**
    - `base64Input` (String): Base64 string in either the standard or the URL-safe alphabet, not both at once; padding is optional and ASCII whitespace is ignored.
    - `encoding` (String): Buffer encoding for the result (`"utf8"`, `"hex"`, etc.).
    - `options.throwOnError` (Boolean): When `false`, invalid input is decoded leniently instead of throwing. Default `true`.
- **Returns:** Decoded string.
- **Throws:** `SyntaxError` when `base64Input` is not valid Base64 and `throwOnError` is `true`.

## Bcrypt (Passwords)

### bcryptHash(plainText, {key = "", preHash = true, strength = 12} = {})

Hashes `plainText` with bcrypt after appending the optional secret `key`.

- **Parameters:**
    - `plainText` (String): Password or other secret to hash.
    - `options.key` (String): Extra secret appended before hashing. Default `""`.
    - `options.preHash` (Boolean): Hash the input with SHA-256 before bcrypt, so inputs over bcrypt's 72-byte limit stay distinct. Default `true`.
    - `options.strength` (Number): bcrypt cost (rounds). Default `12`.
- **Returns:** `Promise<String>` resolving to the bcrypt hash.
- **Throws:** `TypeError` when `plainText` or `key` is not a string, and `RangeError` when `plainText` plus `key` exceed 72 bytes with `preHash` off.

### bcryptVerify(plainText, hash, {key = "", preHash = true, dummy = false} = {})

Verifies that `plainText` (with the same `key`) matches a previously generated bcrypt hash. `preHash` must match the value used during hashing.

- **Parameters:**
    - `plainText` (String): Plaintext to verify.
    - `hash` (String): Bcrypt hash from `bcryptHash`. Nullish input rejects unless `dummy` is set.
    - `options.key` (String): Same `key` used during hashing.
    - `options.preHash` (Boolean): Must match the `preHash` used for `bcryptHash`. Default `true`.
    - `options.dummy` (Boolean|Number): Burns one throwaway bcrypt hash and returns `false` when `hash` is missing, so the call costs the same as a real check. `true` uses the default `strength`, a number uses that cost factor. Default `false`.
- **Returns:** `Promise<Boolean>` resolving to whether it matches.
- **Throws:** `TypeError` when `plainText` or `key` is not a string; input over 72 bytes does not throw.

## File I/O (JSON)

### readJsonFile(filePath, defaultValue)

Asynchronously reads a JSON file and parses it.

- **Parameters:**
    - `filePath` (String): Path to JSON file; a leading UTF-8 BOM is ignored.
    - `defaultValue` (Any): Returned when the file is missing, malformed or unreadable; `null` and `false` count as given. Default: none.
- **Returns:** `Promise` resolving to parsed JSON, or `defaultValue` when reading fails and one is given.
- **Throws:** The read or parse error when no `defaultValue` is given.

### readJsonFileSync(filePath, defaultValue)

Synchronous version of `readJsonFile`.

- **Parameters:**
    - `filePath` (String): Path to JSON file; a leading UTF-8 BOM is ignored.
    - `defaultValue` (Any): Returned when the file is missing, malformed or unreadable; `null` and `false` count as given. Default: none.
- **Returns:** Parsed JSON, or `defaultValue` when reading fails and one is given.
- **Throws:** The read or parse error when no `defaultValue` is given.

### writeJsonFile(filePath, jsonValue, {space} = {})

Asynchronously writes `jsonValue` as JSON.

- **Parameters:**
    - `filePath` (String): Destination path.
    - `jsonValue` (Any): JSON-serializable value.
    - `options.space` (Number|String): Indentation passed to `JSON.stringify`. Default: none, one line.
- **Returns:** `Promise` that resolves once the file is written.
- **Throws:** Rejects with the write error, or with a `TypeError` when `jsonValue` cannot be serialized to JSON.

### writeJsonFileSync(filePath, jsonValue, {space} = {})

Synchronous version of `writeJsonFile`.

- **Parameters:**
    - `filePath` (String): Destination path.
    - `jsonValue` (Any): JSON-serializable value.
    - `options.space` (Number|String): Indentation passed to `JSON.stringify`. Default: none, one line.
- **Throws:** The same errors as `writeJsonFile`, thrown instead of rejected.

## File System

### createNumberedDirs(parentDir, start = 0, end = 9)

Creates `parentDir` (recursive) and a numbered subdirectory for each integer in `[start, end]` (inclusive). Existing directories are kept.

- **Parameters:**
    - `parentDir` (String): Parent directory path.
    - `start` (Number): First subdirectory index. Default `0`.
    - `end` (Number): Last subdirectory index. Default `9`.
- **Returns:** `Promise<void>`.
- **Throws:** `TypeError` when `start` or `end` is not a safe integer, and `RangeError` when `start > end`; nothing is created in either case.

### clearDir(dirPath, {keepDir = true} = {})

Removes everything inside `dirPath` and leaves the directory itself in place.

- **Parameters:**
    - `dirPath` (String): Directory to clear; a symlink to a directory stays a symlink and its target is emptied.
    - `options.keepDir` (Boolean): Keep the root directory, creating it if missing; `false` removes it too. Default `true`.
- **Returns:** `Promise<void>`.
- **Throws:** `ENOTDIR` when `dirPath` is a file and `keepDir` is `true`.

## Process & Network

### executeCommand(command, {throwOnNonZeroExitCode = true} = {})

Runs a shell command (promisified `child_process.exec`) and returns its process result.

- **Parameters:**
    - `command` (String): Shell command line.
    - `options.throwOnNonZeroExitCode` (Boolean): When `false`, a non-zero exit resolves with the result instead of rejecting. Default `true`.
- **Returns:** `Promise<Object>` with `pid`, `exitCode`, and the trimmed `stdout` and `stderr`.
- **Throws:** When the command exits with a non-zero code and `throwOnNonZeroExitCode` is `true`, or ends without an exit code, such as when it is killed or its output passes 100 MB; the error carries the same result as `error.result`. Output on stderr alone does not reject.

### hostIp()

Returns the first public IPv4 address found in the host's network interfaces, skipping internal interfaces and the private, loopback, link-local, carrier-grade NAT, benchmarking and reserved ranges.

- **Returns:** IPv4 address string, or `127.0.0.1` when none qualifies.

### gitVersion({timeZone = "UTC", fallbackVersion} = {})

Builds a version string from the timestamp of the latest git commit in the current working directory.

- **Parameters:**
    - `options.timeZone` (String): IANA time zone the timestamp is shown in, such as `"Europe/Istanbul"`. Default `"UTC"`.
    - `options.fallbackVersion` (String): Version returned when git is unavailable, the directory is not a repository or it has no commit. Default: none.
- **Returns:** `Promise<String>` resolving to a `YYMMDD.HHMM` string, or `fallbackVersion` when git fails and one is given.
- **Throws:** `RangeError` when `timeZone` is not a valid time zone, and the git error when git fails and no `fallbackVersion` is given.

## Time & Async

### delaySync(delayMs)

Blocks the current thread for the given number of milliseconds via `Atomics.wait`.

- **Parameters:**
    - `delayMs` (Number): Delay in milliseconds; zero, negative and non-numeric values return immediately, and `Infinity` blocks the thread for good.
