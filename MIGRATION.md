# Migration Guide

## v18 → v19

No export was removed or renamed, and every v18 call keeps its signature.

### Calls that now throw

- `coerceObjectNumbers`, `coerceObjectIntegers` and `coerceObjectStrings` throw a `TypeError` when a value to convert is read-only, as in a frozen object. This changes only for `require("melperjs")`: the CommonJS build used to skip the value silently, while the ES module build already threw.
  `coerceObjectNumbers(frozenSettings)` → `coerceObjectNumbers(structuredClone(frozenSettings))`

### Changed behaviour and results

- A class that extends `Exception` now creates instances of itself. `new HttpError("x")` used to return a plain `Exception`, so `error instanceof HttpError` was `false` and the methods of `HttpError` were missing. Branches that check for the derived class now run. `error.name` is still `"Exception"` unless you pass `name`.

### TypeScript

The package now ships type declarations for `melperjs` and `melperjs/node`, in both module formats. Code that compiled against an untyped `melperjs` can report new errors.

- Delete your own `declare module "melperjs"` declaration. TypeScript uses it in place of the shipped types.
- Delete `// @ts-expect-error` above a `melperjs` import. It now fails as an unused directive.
- `normalizeProxy`, `parseProxy`, `proxyValue` and `findNodeByKey` can return `null`, and `randomElement`, `randomWeighted` and their `secureRandom*` versions can return `undefined`. Under `strict`, check the result before you use it.
- `cookiesToHeader` and the `replacements` of `proxyValue` reject an object typed with an `interface`. Use a `type` alias, or spread the object.
  `cookiesToHeader(session)` → `cookiesToHeader({...session})`
- The types of `melperjs/node` need `moduleResolution` set to `node16`, `nodenext` or `bundler`.

### New in v19

- `proxyValue` option `throwOnEmpty`: throws when the proxy list is empty instead of returning `null`.
- `proxyValue` option `throwOnUnfilled`: throws when a `{...}` placeholder is left in the URL.
- `Exception` inherits the static members of `Error`, such as `Exception.captureStackTrace`.
- Exported types `ParsedProxy` (`melperjs`) and `CommandResult` (`melperjs/node`).

### Search your code for

- Read-only input in CommonJS code: `coerceObjectNumbers(`, `coerceObjectIntegers(`, `coerceObjectStrings(`
- Changed results: `extends Exception`
- Type workarounds: `declare module "melperjs`, `@ts-expect-error`

## v17 → v18

### Calls that fail silently

These old calls still run without an error after the upgrade, but do something different.

Optional values moved into a trailing options object for `clearDir`, `randomUuid`, `secureRandomUuid`, `randomString`, `secureRandomString`, `cookiesFromResponse`, `retry`, `limitString`, `titleCase` and `Exception`. A non-object value in the options slot is ignored and the defaults apply. Only `null` throws a `TypeError`.

- `clearDir(dir, false)` keeps the directory instead of removing it. Use `clearDir(dir, {keepDir: false})`.
- `randomUuid(false)` and `secureRandomUuid(false)` keep the dashes. Use `randomUuid({useDashes: false})`.
- `randomString(20, false, true)` uses lowercase letters and digits. Use `randomString(20, {numbers: false, uppercase: true})`. Same for `secureRandomString`.
- `cookiesFromResponse(response, true)` does not decode values. Use `cookiesFromResponse(response, {decodeValues: true})`.
- `retry(task, 3, onError)` makes one attempt and never calls `onError`. Use `retry(task, {maxAttempts: 3, onError})`.
- `limitString(text, 10, "…")` uses `"..."`. Use `limitString(text, 10, {omission: "…"})`.
- `titleCase(text, "-")` splits on spaces, not `-`. Use `titleCase(text, {separator: "-"})`.
- `Exception("x", {status: 404}, "NotFound")` leaves `response` empty and the name `"Exception"`. Use `Exception("x", {response: {status: 404}, name: "NotFound"})`.

Seconds became milliseconds:

- `sleep(2)` waits 2 milliseconds instead of 2 seconds, since `sleep` takes milliseconds from 18.1.0 on. Use `sleep(2000)`.

Swapped argument order:

- `findNodeByKey("id", tree)` returns `null`. Use `findNodeByKey(tree, "id")`.

Missing `await` on functions that now return promises (see [Async changes](#async-changes)):

- `if (bcryptVerify(password, hash))` is always true, since a promise is truthy. Use `if (await bcryptVerify(password, hash))`.
- `bcryptHash`, `gitVersion` and `createNumberedDirs` return a promise in place of the old value or side effect.

Changed outputs:

- `fnv1a`, `hexFromSeed`, `mulberry32` with a string seed, and `proxyValue` `{SESSION}` values built from a fixed `SESSION` give different strings and numbers.
- `castString`, `coerceObjectStrings` (was `objectStringify`), `coerceObjectNumbers` and `coerceObjectIntegers` give different results for some inputs.
- `executeCommand` resolves with an object, so `` `${await executeCommand(cmd)}` `` gives `"[object Object]"`.
- `hostIp` can return `127.0.0.1` on a host that has only private addresses.
- `isBlank` (was `checkEmpty`) no longer counts a `Date`, an `Error`, a function, a symbol or a non-zero `BigInt` as blank.
- `cookiesFromHeader` keeps the first of two cookies with the same name instead of the last.
- `Exception` keeps a `response` that has no own keys, such as a fetch `Response`, instead of replacing it with `{}`.
- `unwrapDefault` returns a plain `{default: ...}` object as is.
- `promiseTimeout` rejects with a `TimeoutError` that has a different message, so code that matches `"Promise timed out"` stops matching.
- `normalizeProxy` and `parseProxy` lowercase the scheme, and `proxyValue` replaces every occurrence of a placeholder.

### Removed exports

- `sleepMs(ms)` → `sleep(ms)`, or `delay(ms)` from `es-toolkit` on 18.0.0.
- `sleepSync(seconds)` → `delaySync(seconds * 1000)` from `melperjs/node`.
- `sleepMsSync(ms)` → `delaySync(ms)` from `melperjs/node`.
- `pascalCase` → `pascalCase` from `es-toolkit`.
- `uuidFromSeed` (node) → `v5` from the `uuid` package. Its output differs from the old MD5-based values.

### Renamed exports

| v17 | v18 |
| --- | --- |
| `time` | `unixTime` |
| `isValidURL` | `isValidUrl` |
| `safeString` | `stripHtml` |
| `seedHex` | `hexFromSeed` |
| `checkEmpty` | `isBlank` |
| `objectStringify` | `coerceObjectStrings` |
| `isTransientHttpCode` | `isTransientHttpStatus` |
| `base64Encode` (node) | `encodeBase64` |
| `base64Decode` (node) | `decodeBase64` |
| `clearDirectory` (node) | `clearDir` |

`seedHex`, `objectStringify` and `base64Decode` also changed behaviour under their new names. See below.

### Changed signatures

- `sleep(seconds)` → `sleep(delayMs)`, in milliseconds. 18.0.0 has no `sleep`; it came back in 18.1.0. On 18.0.0, use `delay(seconds * 1000)` from `es-toolkit`.
  `sleep(2)` → `sleep(2000)`
- `forever(delayMs, task, onError, onFinally)` → `forever(task, delayMs, {onError, onFinally})`. The old order rejects with `delayMs must be a positive number`.
  `forever(1000, task)` → `forever(task, 1000)`
- `promiseTimeout(ms, promise)` → `promiseTimeout(promise, timeoutMs)`. The old order rejects with a `RangeError`.
  `promiseTimeout(5000, request)` → `promiseTimeout(request, 5000)`
- `findNodeByKey(key, node, pair)` → `findNodeByKey(node, key, expectedValue)`.
  `findNodeByKey("id", tree, 7)` → `findNodeByKey(tree, "id", 7)`
- `retry(task, maxAttempts, onError, {delayMs, backoffFactor})` → `retry(task, {maxAttempts, onError, delayMs, backoffFactor, signal})`.
  `retry(task, 3, onError, {delayMs: 500})` → `retry(task, {maxAttempts: 3, onError, delayMs: 500})`
- `randomString(length, useNumbers, useUppercase)` → `randomString(length, {numbers, uppercase})`. Same for `secureRandomString`.
  `randomString(16, true, true)` → `randomString(16, {uppercase: true})`
- `randomUuid(useDashes)` → `randomUuid({useDashes})`. Same for `secureRandomUuid`.
  `randomUuid(false)` → `randomUuid({useDashes: false})`
- `limitString(string, limit, omission)` → `limitString(string, limit, {omission, position})`.
  `limitString(text, 20, "…")` → `limitString(text, 20, {omission: "…"})`
- `titleCase(string, separator)` → `titleCase(string, {separator, locale})`.
  `titleCase(text, "_")` → `titleCase(text, {separator: "_"})`
- `cookiesFromResponse(response, decodeValues)` → `cookiesFromResponse(response, {decodeValues})`.
  `cookiesFromResponse(res, true)` → `cookiesFromResponse(res, {decodeValues: true})`
- `Exception(message, response, name)` → `Exception(message, {response, name})`.
  `Exception("x", res, "HttpError")` → `Exception("x", {response: res, name: "HttpError"})`
- `clearDirectory(path, keepDir)` → `clearDir(path, {keepDir})`.
  `clearDirectory(dir, false)` → `clearDir(dir, {keepDir: false})`
- `readJsonFile(path, defaultValue = {})` → `readJsonFile(path, defaultValue)` with no default. Same for `readJsonFileSync`. See below.

### Changed behaviour and results

- `fnv1a` returns an 8-character hex string instead of base 36: `fnv1a("hello")` was `"m3bicr"`, now `"4f9f2cab"`.
- `mulberry32` seeds a string with its FNV-1a hash, so string-seeded output changes. A numeric seed is truncated to an integer first, so a negative fractional seed also changes. Integer seeds give the same output.
- `hexFromSeed` (was `seedHex`) changes with `mulberry32` for every seed, since it turns the seed into a string first. So do `proxyValue` `{SESSION}` values when `SESSION` is a fixed value rather than a function or omitted.
- `castString` keeps the content of more values:
  - `Date` → bare ISO string (was a quoted JSON string); an invalid `Date` → `""` (was `"null"`).
  - `URL` → its `href` (was quoted).
  - `Map` → JSON object, `Set` → JSON array (both were `"{}"`).
  - An object holding a `BigInt` → JSON with the `BigInt` as a string (was `"{}"`).
  - `Error` and `RegExp` → `String(value)`, such as `"TypeError: bad input"` and `"/a+/g"` (both were `"{}"`).
  - `fnv1a`, `hexFromSeed` and `coerceObjectStrings` use `castString`, so their results change for these values too.
- `coerceObjectStrings` (was `objectStringify`):
  - `null` and `undefined` become `""` instead of `"null"` and `"undefined"`.
  - Only plain objects and arrays are walked. Any other object, such as a `Date` or a class instance, is replaced with its `castString` value (was left as is or walked into).
  - Circular references no longer overflow the stack.
- `coerceObjectNumbers` and `coerceObjectIntegers` also convert values inside nested plain objects and arrays. An integer string beyond `Number.MAX_SAFE_INTEGER`, such as a 64-bit ID, stays a string instead of losing precision, and `coerceObjectNumbers` leaves `"1e999"` as a string instead of turning it into `Infinity`. The coerce functions write only values that change, so a frozen object with nothing to convert no longer throws.
- `isBlank` (was `checkEmpty`): `0n` is blank and any other `BigInt` is not (`5n` was blank). A `Date`, an `Error`, a function and a symbol are not blank (all were blank). `randomWeighted`, `randomElement` and their `secureRandom*` versions use `isBlank` for their empty-input check.
- `findNodeByKey`: a `null` `expectedValue` matches a literal `null` instead of any value. Omit `expectedValue` to match any value. The comparison uses `Object.is`, so `NaN` matches `NaN` and `-0` no longer matches `0`. Circular references no longer overflow the stack.
- `unwrapDefault` unwraps only an object with a truthy `__esModule` and a real module namespace, as Babel and TypeScript do. A plain object with a `default` property comes back as is: `unwrapDefault({default: "blue", dark: "black"})` was `"blue"`.
- `Exception` keeps any `response` except `null` and `undefined`. It used to replace every blank value, such as a fetch `Response`, `0` or `""`, with `{}`.
- `getResponseError` serializes an object response body as JSON (was `"[object Object]"`), trims the text before it cuts it to `limit`, and converts a thrown value that is not an `Error`, such as a string, with `castString` (it returned `""`).
- `promiseTimeout` rejects with es-toolkit's `TimeoutError` instead of `Error("Promise timed out after Xms")`.
  `error.message.includes("timed out")` → `error instanceof TimeoutError` (`import {TimeoutError} from "es-toolkit/error"`)
- `forever` stops as soon as `onError` throws. It used to wait `delayMs` once more before it rejected.
- `promiseSilent` always returns a promise. It returned `undefined` for `null` and threw for any other value that is not a promise.
- `shuffleString` moves an emoji or another astral character as one character (it used to split it into broken halves), and returns `""` for `null` or `undefined` instead of throwing.
- `splitTrim` also splits on a lone `\r` by default, and returns `[]` for `null` or `undefined` instead of throwing.
- `secureRandomWeighted` picks fractional weights in proportion. `{a: 0.3, b: 0.7}` always gave `"a"`, and a fractional total above 1 threw.
- `CONSTANTS` is frozen. Assigning to one of its properties throws in strict mode, which every ES module uses.
- `limitString`: a `limit` below the omission length returns the omission alone (`limitString("abc", 2)` was `"ab..."`, now `"..."`). A non-string input is converted with `castString` instead of throwing.
- `cookiesFromResponse` (set-cookie-parser 4): cookie names and values are trimmed, and a cookie whose name and value are both empty is skipped. The parser no longer logs warnings.
- `cookiesFromHeader` keeps the first value of a repeated cookie name, as jshttp/cookie does (was the last). `cookiesFromResponse` still keeps the last one, as a browser applies `Set-Cookie` headers in order.
- `cookiesFromHeader` and `cookiesFromResponse` return an object without a prototype, so a cookie named `__proto__` cannot change it. Property access, `Object.keys`, spread and `JSON.stringify` work as before; `cookies.hasOwnProperty(name)` and `String(cookies)` throw.
  `cookies.hasOwnProperty("session")` → `Object.hasOwn(cookies, "session")`
- `normalizeProxy` and `parseProxy` lowercase the scheme: `HTTP://host:80` → `http://host:80`. A bracketed IPv6 host, such as `[2001:db8::1]:8080`, now works in every format; it used to be split at its colons.
- `parseProxy` returns an IPv6 `host` without brackets and leaves `port` out when the input has no numeric port, as Node's `urlToHttpOptions` does (it used to be `NaN`).
- `proxyValue` replaces every occurrence of a placeholder (only the first used to change) and inserts a value as is, so `$&` in a value is no longer expanded.
- `executeCommand` (node) resolves with `{pid, exitCode, stdout, stderr}` instead of the `stdout` string; `stderr` is trimmed too. A non-zero exit still rejects, with the same object as `error.result`.
  `const out = await executeCommand(cmd)` → `const {stdout: out} = await executeCommand(cmd)`
- `readJsonFile` and `readJsonFileSync` (node) throw on a missing or broken file instead of returning `{}`. Pass `{}` as `defaultValue` to keep the old result.
  `readJsonFile(path)` → `readJsonFile(path, {})`
- `decodeBase64` (node, was `base64Decode`) throws a `SyntaxError` for input that is not Base64, including input that mixes the standard and URL-safe alphabets or holds whitespace other than ASCII whitespace. Pass `{throwOnError: false}` to keep the old lenient decode.
  `base64Decode(text)` → `decodeBase64(text, "utf8", {throwOnError: false})`
- `gitVersion` (node) rejects when git is unavailable, the directory is not a repository or has no commit, instead of returning `"1.0"`. Pass `{fallbackVersion: "1.0"}` to keep the old result.
  `gitVersion()` → `await gitVersion({fallbackVersion: "1.0"})`
- `hostIp` (node) skips `10.0.0.0/8`, `172.16.0.0/12`, `100.64.0.0/10`, `169.254.0.0/16`, `0.0.0.0/8`, `192.0.0.0/24`, `198.18.0.0/15` and `240.0.0.0/4` besides `192.168.0.0/16` and loopback. A host with only private addresses, such as a cloud server behind NAT, gets `127.0.0.1`. On Node 18.0 to 18.3 it no longer always returns `127.0.0.1`.
- `clearDir` (node, was `clearDirectory`) empties the directory in place, as fs-extra's `emptyDir` does, instead of deleting and creating it again. The directory keeps its mode, and a symlink to a directory stays a symlink while its target is emptied.
- `executeCommand` (node) accepts up to 100 MB of output; Node's default of 1 MiB used to reject larger output.

### Calls that now throw

These calls used to run without an error. They now throw, or reject when the function is async.

- `randomString`, `randomHex`, `hexFromSeed`, `secureRandomString` and `secureRandomHex` throw a `RangeError` for a length that is not a non-negative safe integer. A fractional length used to round up, a missing length gave `""`, and `secureRandomString(2.5)` looped forever.
- `randomInteger` throws a `TypeError` for a bound that is not a safe integer, such as `1.5` or `NaN` (both were accepted), and a `RangeError` when `max <= min` (was a plain `Error`).
- `randomWeighted` and `secureRandomWeighted` throw a `RangeError` when the total of the weights is not a positive finite number (they returned `undefined`).
- `bcryptHash` and `bcryptVerify` (node) reject with a `TypeError` when `plainText` or `key` is not a string. A number used to be hashed as its text, so a hash stored from `bcryptHash(1234)` still verifies with `bcryptVerify(String(1234), hash)`.
  `bcryptVerify(pin, hash)` → `bcryptVerify(String(pin), hash)`
- `bcryptHash` (node) with `preHash: false` rejects with a `RangeError` when `plainText` plus `key` pass 72 bytes; bcrypt used to cut them silently. `bcryptVerify` still checks hashes stored that way.
- `promiseTimeout` and `waitForProperty` reject with a `RangeError` when `timeoutMs` is not a positive number. Without `timeoutMs`, `promiseTimeout` used to time out at once and `waitForProperty` polled forever.
- `retry` rejects with a `RangeError` unless `maxAttempts` is a positive integer or `Infinity`. `maxAttempts: 0` used to resolve with `undefined` without calling `task`.
- `coerceObjectNumbers`, `coerceObjectIntegers` and `coerceObjectStrings` throw a `TypeError` for a primitive such as a number, which they used to return unchanged.
- `createNumberedDirs` (node) rejects with a `TypeError` when `start` or `end` is not a safe integer, and with a `RangeError` when `start > end`, before it creates anything.
- `clearDir` (node) rejects with `ENOTDIR` when the path is a file. `clearDirectory` used to delete the file and create a directory in its place.
- `writeJsonFile` and `writeJsonFileSync` (node) throw a `TypeError` for a value JSON cannot hold, such as `undefined`. `writeJsonFile` is `async`, so a circular value rejects instead of throwing before a promise exists.

### Async changes

These functions now return promises. Add `await`.

- `bcryptHash(plainText, options)` resolves with the hash.
- `bcryptVerify(plainText, hash, options)` resolves with a boolean. A missing hash with `dummy` off rejects instead of throwing.
- `gitVersion(options)` resolves with the version string.
- `createNumberedDirs(parentDir, start, end)` resolves when every directory exists.

### New in v18

- `maskString(string, startLength, endLength, {maskLength, maskCharacter, keptRatio})`: masks a string and keeps a part of each end.
- `randomFloat(min, max)` and `secureRandomFloat(min, max)` (node): a random floating-point number in `[min, max)`.
- `Exception` option `cause`, passed to the `Error` constructor.
- `limitString` option `position`: `"start"`, `"middle"` or `"end"`.
- `titleCase` option `locale`.
- `retry` option `signal`: an `AbortSignal` that cancels further attempts.
- `Exception` errors pass `instanceof Exception`.
- `hash`, `md5` and `sha256` take a `length` argument that shortens the hex digest: `md5(text, 10)`.
- `encodeBase64` option `urlSafe` for Base64URL output.
- `decodeBase64` option `throwOnError`.
- `executeCommand` option `throwOnNonZeroExitCode`: `false` resolves with the result on a non-zero exit.
- `gitVersion` options `timeZone` (default `"UTC"`) and `fallbackVersion`.
- `readJsonFile` and `readJsonFileSync` skip a leading UTF-8 BOM (such a file used to return `defaultValue`).
- `writeJsonFile` and `writeJsonFileSync` option `space` for indentation.

### Search your code for

- Seconds became milliseconds: `sleep(`
- Removed: `sleepMs(`, `sleepSync(`, `sleepMsSync(`, `pascalCase(`, `uuidFromSeed(`
- Renamed: `time(`, `isValidURL`, `safeString`, `seedHex`, `checkEmpty`, `objectStringify`, `isTransientHttpCode`, `base64Encode`, `base64Decode`, `clearDirectory`
- Argument order: `forever(`, `promiseTimeout(`, `findNodeByKey(`
- Positional options: `retry(`, `randomString(`, `secureRandomString(`, `randomUuid(`, `secureRandomUuid(`, `limitString(`, `titleCase(`, `cookiesFromResponse(`, `Exception(`, `clearDir(`
- Missing `await`: `bcryptHash(`, `bcryptVerify(`, `gitVersion(`, `createNumberedDirs(`
- Changed results: `executeCommand(`, `readJsonFile(`, `readJsonFileSync(`, `decodeBase64(`, `hostIp(`, `fnv1a(`, `mulberry32(`, `hexFromSeed(`, `{SESSION}`, `castString(`, `coerceObjectStrings(`, `coerceObjectNumbers(`, `coerceObjectIntegers(`, `isBlank(`, `unwrapDefault(`, `Exception(`, `getResponseError(`, `findNodeByKey(`, `cookiesFromHeader(`, `normalizeProxy(`, `parseProxy(`, `proxyValue(`, `clearDir(`
- Cookie results without a prototype: `.hasOwnProperty(` and `String(` on what `cookiesFromHeader(` and `cookiesFromResponse(` return
- Timeout errors: `"Promise timed out"`, `"timed out after"`
- Calls that now throw: `randomString(`, `randomHex(`, `hexFromSeed(`, `secureRandomString(`, `secureRandomHex(`, `randomInteger(`, `randomWeighted(`, `secureRandomWeighted(`, `bcryptHash(`, `bcryptVerify(`, `promiseTimeout(`, `waitForProperty(`, `retry(`, `createNumberedDirs(`, `writeJsonFile(`, `writeJsonFileSync(`, `CONSTANTS.`
