# General Functions

Browser-safe utilities exported from `melperjs`. They use no Node.js APIs, so every function runs in the browser and in Node.js without polyfills.

## Constants

- `CONSTANTS.LOWER_CASE`: lowercase ASCII letters (`a-z`).
- `CONSTANTS.UPPER_CASE`: uppercase ASCII letters (`A-Z`).
- `CONSTANTS.HEXADECIMAL`: hex digits (`0-9a-f`).
- `CONSTANTS.NUMBERS`: decimal digits (`0-9`).
- `CONSTANTS.INT32_MIN`: `-2147483648`.
- `CONSTANTS.INT32_MAX`: `2147483647`.

## Errors

### Exception(message, {response = {}, name = null, cause} = {})

- **Parameters:**
  - `message` (String): Human-readable error message.
  - `options.response` (Any): Payload attached as `error.response` unchanged; `null` and `undefined` become `{}`.
  - `options.name` (String|null): Overrides `error.name`. Defaults to `"Exception"`.
  - `options.cause` (Any): Stored as `error.cause`. Omitted means no `cause` property.
- **Returns:** `Exception` instance, also an `Error`, with `.response` and `.name` populated; a class that extends `Exception` gets an instance of that class.

## Time & Async

### unixTime()

Returns the current Unix timestamp in whole seconds.

- **Returns:** Seconds since the epoch.

### sleep(delayMs, {signal} = {})

Re-exports es-toolkit's `delay`.

- **Parameters:**
  - `delayMs` (Number): Delay in milliseconds; zero, negative and non-numeric values resolve without waiting.
  - `options.signal` (AbortSignal): Cancels the wait.
- **Returns:** `Promise<undefined>` that resolves after the delay.
- **Throws:** es-toolkit's `AbortError` when `signal` is aborted.

### promiseTimeout(promise, timeoutMs)

Races a promise against a timer with es-toolkit's `withTimeout`. It rejects if the promise doesn't settle in time.

- **Parameters:**
  - `promise` (Promise|Any): The work to await; a non-promise value resolves at once.
  - `timeoutMs` (Number): Maximum wait time in milliseconds before rejecting.
- **Returns:** `Promise` that settles with the inner promise's value.
- **Throws:** es-toolkit's `TimeoutError` when the time runs out, and `RangeError` when `timeoutMs` is not a positive number.

### promiseSilent(promise)

Awaits a promise but swallows both the resolved value and any rejection. Handy for fire-and-forget work where you only care about the side effects.

- **Parameters:**
  - `promise` (Promise|Any): The promise to consume silently; a non-promise value, `null` included, resolves at once.
- **Returns:** `Promise<undefined>` that always resolves.

### settleAll(tasks) / settleAll(inputs, run, {concurrency = Infinity} = {})

Waits for every task to finish and collects all failures.

- **Parameters:**
  - `tasks` (Array): Promises or values to await.
  - `inputs` (Array): Inputs to pass to `run`.
  - `run` (Function): Called as `run(input, index)`. May return a value or a promise.
  - `options.concurrency` (Number): Maximum simultaneous calls to `run`. Defaults to `Infinity`.
- **Returns:** A promise for the results in input order, or `[]` for empty input.
- **Throws:** `AggregateError` with all thrown errors and rejection reasons in input order in `.errors`, or `RangeError` if the limit is neither a positive safe integer nor `Infinity`.

### SingleFlight

Create an instance with `new SingleFlight()` and reuse it across calls. Each instance tracks automatic and explicit keys separately.

#### runAuto(startTask, ...taskArgs)

Shares a pending task when the function and all arguments match.

- **Parameters:**
  - `startTask` (Function): The same function reference must be used across calls. It can return a value or a promise.
  - `...taskArgs` (Any): Arguments passed to `startTask`. Their number and order must match. Each argument follows `Map` key equality, so objects match by reference.
- **Returns:** Overlapping calls share the same `Promise`, including any rejection if the task throws or rejects. The next call after settlement starts fresh.

#### getAuto(startTask, ...taskArgs)

Looks up a pending task without starting or registering work.

- **Parameters:**
  - `startTask` (Function): The function reference passed to `runAuto`. The lookup never calls it.
  - `...taskArgs` (Any): Arguments in the same number and order as in `runAuto`. Each argument follows `Map` key equality.
- **Returns:** The exact `Promise` returned by `runAuto`, or `undefined` immediately if no matching task is pending.

#### runByKey(taskKey, startTask)

Shares a pending task by key. Only the first call runs its function.

- **Parameters:**
  - `taskKey` (Any): Identifies the task. Object keys match by reference.
  - `startTask` (Function): Called without arguments when no work is pending for the key. It can return a value or a promise.
- **Returns:** The same `Promise` for overlapping calls with the same key. It resolves with the task's result or rejects if the task throws or rejects. The next call after settlement starts fresh.

#### getByKey(taskKey)

Looks up a pending task by key without starting or registering work.

- **Parameters:**
  - `taskKey` (Any): The key passed to `runByKey`. Object keys match by reference.
- **Returns:** The exact `Promise` returned by `runByKey`, or `undefined` immediately if no task is pending for the key.

### forever(task, delayMs, {onError = null, onFinally = null} = {})

Runs `task` in an endless loop and waits `delayMs` between iterations. Any callback can return a positive number to replace `delayMs`.

- **Parameters:**
  - `task` (Function): Async function to invoke each iteration. Exceptions go to `onError`, or are ignored when it is `null`.
  - `delayMs` (Number): Initial delay in milliseconds between iterations.
  - `options.onError` (Function): Called with the caught error when `task` throws. Throwing from here runs `onFinally` once and stops the loop at once, without the delay.
  - `options.onFinally` (Function): Called after every iteration (success or failure). Errors thrown here are swallowed.
- **Returns:** Promise that never resolves on its own; it rejects when `onError` throws.
- **Throws:** When `delayMs` is not a positive finite number.

### retry(task, {maxAttempts = 1, onError = null, delayMs = 0, backoffFactor = 1, signal = null} = {})

Calls `task` up to `maxAttempts` times and returns the first successful result. After each failed attempt it can wait `delayMs * backoffFactor^(attempt-1)` before the next one.

- **Parameters:**
  - `task` (Function): Async function to attempt.
  - `options.maxAttempts` (Number): Total attempt count (1 = no retries): a positive integer or `Infinity`. Default `1`.
  - `options.onError` (Function): Called as `(error, attempt)` after each failed attempt; the next attempt waits for it.
  - `options.delayMs` (Number): Base delay between retries in ms. `0` disables delay.
  - `options.backoffFactor` (Number): Multiplier applied per attempt. `1` keeps delay constant; `2` doubles each retry.
  - `options.signal` (AbortSignal): Cancels before the next attempt and during the delay between attempts.
- **Returns:** The first non-throwing result of `task`.
- **Throws:** The last error after `maxAttempts` failures, `signal.reason` (an `AbortError` by default) when `signal` is aborted, or `RangeError` for an invalid `maxAttempts`.

## Strings

### isValidUrl(url)

Tests whether the input parses as a valid URL via the `URL` constructor.

- **Parameters:**
  - `url` (String): Candidate URL.
- **Returns:** `Boolean`.

### splitTrim(string, separator = null)

Splits a string, trims each piece, and drops empty results. Default separator is any newline: `\r\n`, `\r` or `\n`.

- **Parameters:**
  - `string` (String): Source text, converted with `castString`; nullish input gives `[]`.
  - `separator` (String|RegExp|null): Custom delimiter; `null` falls back to newlines.
- **Returns:** Array of non-empty trimmed strings.

### titleCase(string, {separator = " ", locale = undefined} = {})

Capitalizes the first letter of each word delimited by `separator` and leaves the other characters as they are.

- **Parameters:**
  - `string` (String): Input text; nullish input becomes `""`.
  - `options.separator` (String): Word boundary. Defaults to a single space.
  - `options.locale` (String): BCP 47 tag for locale-aware casing. Omitted means locale-independent casing.
- **Returns:** Title-cased string.

### castString(value)

Converts any value to a string.

- **Parameters:**
  - `value` (Any): Value to convert.
- **Returns:** `String`: `""` for `null`, `undefined` or an invalid `Date`; the input itself for a string; `String(value)` for an `Error` or `RegExp`, such as `"TypeError: bad input"`; `JSON.stringify` output for objects and arrays, with `Map` as an object, `Set` as an array and `BigInt` as a string; the bare text for objects whose JSON form is a string, such as an ISO date or a URL; `"{}"` when serialization throws; and `String(value)` for other primitives.

### limitString(string, limit = 35, {omission = "...", position = "end"} = {})

Truncates a string if it exceeds `limit` characters and puts `omission` where the text was cut.

- **Parameters:**
  - `string` (String): Input text; nullish input becomes `""`.
  - `limit` (Number): Maximum length of the result (including `omission`); a limit below the omission length yields `omission` alone, and a NaN or negative limit counts as `0`.
  - `options.omission` (String): Marker placed where the text was cut. Default `"..."`.
  - `options.position` (String): Where to cut: `"start"`, `"middle"` or `"end"`. `"middle"` gives the extra kept character to the start when the split is uneven; any other value acts as `"end"`.
- **Returns:** Truncated string, or the input unchanged when it fits within `limit`.

### maskString(string, startLength = 0, endLength = 0, {maskLength = 3, maskCharacter = "*", keptRatio = 0.5} = {})

Replaces a string with a mask and keeps `startLength` characters at the start and `endLength` at the end. It keeps at most `keptRatio` of the string, rounded down.

- **Parameters:**
  - `string` (String): Input text; nullish input becomes `""`.
  - `startLength` (Number): Characters to keep at the start, rounded down; a negative or NaN value counts as `0`. Default `0`.
  - `endLength` (Number): Characters to keep at the end, read like `startLength`. Default `0`. When both ends ask for more than `keptRatio` allows, the allowed length is shared between them in proportion and the extra character goes to the start.
  - `options.maskLength` (Number|null): Number of mask characters, the same for every input. `null` uses one mask character per hidden character.
  - `options.maskCharacter` (String): Character the mask is made of.
  - `options.keptRatio` (Number): Largest share of the string that stays visible, from `0` to `1`; values outside that range are clamped to it. Default `0.5`; `1` can show the whole string.
- **Returns:** Masked string, or `""` for empty input.

### stripHtml(string)

Strips every HTML tag from untrusted text with the `xss` library. It also removes the content of `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>` and `<form>` tags.

- **Parameters:**
  - `string` (String): Untrusted text.
- **Returns:** Sanitized string with no tags, or `""` for empty or missing input.

### shuffleString(string)

Randomly reorders the characters in a string using es-toolkit's `shuffle` (Fisher-Yates).

- **Parameters:**
  - `string` (String): Source string, converted with `castString`; an emoji or other astral character moves as one character.
- **Returns:** Shuffled string of the same length, or `""` for nullish input.

## Random (non-cryptographic, Math.random)

These helpers are not suitable for security tokens. For tokens, keys and nonces, use the `secureRandom*` functions in [Node.js Functions](node.md).

### randomBoolean()

Returns a random `true` or `false` with uniform probability.

- **Returns:** `Boolean`.

### randomString(length, {numbers = true, uppercase = false} = {})

Generates a random string of lowercase letters, plus the character sets the options add.

- **Parameters:**
  - `length` (Number): Output length.
  - `options.numbers` (Boolean): Include digits `0-9`. Default `true`.
  - `options.uppercase` (Boolean): Include uppercase letters. Default `false`.
- **Returns:** Random string.
- **Throws:** `RangeError` when `length` is not a non-negative safe integer.

### randomHex(length)

Generates a random hexadecimal string.

- **Parameters:**
  - `length` (Number): Output length.
- **Returns:** Hex string of the requested length.
- **Throws:** `RangeError` when `length` is not a non-negative safe integer.

### randomInteger(min, max)

Returns a random integer in `[min, max)` with es-toolkit's `randomInt`.

- **Parameters:**
  - `min` (Number): Inclusive lower bound, or `max` when called with one argument.
  - `max` (Number): Exclusive upper bound.
- **Returns:** Integer in `[min, max)`.
- **Throws:** `TypeError` when a bound is not a safe integer, and `RangeError` when `max <= min`.

### randomFloat(min, max)

Returns a random floating-point number in `[min, max)` with es-toolkit's `random`.

- **Parameters:**
  - `min` (Number): Inclusive lower bound, or `max` when called with one argument.
  - `max` (Number): Exclusive upper bound.
- **Returns:** Number in `[min, max)`.
- **Throws:** `TypeError` when a bound is not a finite number, and `RangeError` when `max <= min`.

### randomUuid({useDashes = true} = {})

Generates a random UUID v4-shaped string.

- **Parameters:**
  - `options.useDashes` (Boolean): When `false`, dashes are stripped.
- **Returns:** UUID string.

### randomWeighted(weights)

Picks a random key from `weights` with probability proportional to its weight.

- **Parameters:**
  - `weights` (Object): Map of key → non-negative weight; fractions such as `0.3` work.
- **Returns:** Selected key, or `undefined` for empty or nullish input.
- **Throws:** `RangeError` when the total of the weights is not a positive finite number.

### randomElement(collection)

Picks a random value from an array or from an object's own enumerable values.

- **Parameters:**
  - `collection` (Array|Object): Source collection.
- **Returns:** A random value, or `undefined` for empty or nullish input.

## Deterministic Random (seeded)

### mulberry32(seed)

Returns a deterministic Mulberry32 pseudo-random number generator. Each call to the returned function produces a float in `[0, 1)`.

- **Parameters:**
  - `seed` (Number|String): Seed value; a string is hashed with 32-bit FNV-1a, and a number is truncated to a 32-bit integer.
- **Returns:** Function that returns a `Number` in `[0, 1)` per call.

### hexFromSeed(seed, length)

Builds a hex string of the requested length from a seed with `mulberry32`. The same seed always gives the same output.

- **Parameters:**
  - `seed` (Any): Seed value, converted with `castString`.
  - `length` (Number): Output length in hex characters. Required.
- **Returns:** Hex string.
- **Throws:** `RangeError` when `length` is not a non-negative safe integer.

## Hashing

### fnv1a(value)

Hashes the UTF-8 bytes of a value with the 32-bit FNV-1a algorithm.

- **Parameters:**
  - `value` (Any): Value to hash. Non-strings go through `castString` first.
- **Returns:** 8-character lowercase hex string.

## Predicates

### isBlank(value)

Checks whether a value has no content, using es-toolkit's `isEmpty` for everything except numbers, BigInts, functions, symbols, dates and errors.

- **Parameters:**
  - `value` (Any): Value to test.
- **Returns:** `Boolean`: `true` for `null`, `undefined`, `0`, `0n`, booleans, and empty strings, arrays, objects, `Map`s and `Set`s; `false` for other numbers and BigInts, including `NaN`, for functions, symbols, `Date`s and `Error`s, and for a whitespace-only string.

### isInt32(value)

Tests whether `value` is an integer within the signed 32-bit range.

- **Parameters:**
  - `value` (Any): Value to test.
- **Returns:** `Boolean`.

### isPositiveNumber(value)

Tests whether `value` is a finite positive number.

- **Parameters:**
  - `value` (Any): Value to test.
- **Returns:** `Boolean`; `false` for `0`, negatives, `NaN`, `Infinity` and non-numbers.

## Objects

### coerceObjectNumbers(object)

Converts the numeric string values in an object, such as `"1.5"`, `"-3"` or `"1e3"`, to `Number`.

- **Parameters:**
  - `object` (Object|Array): Object to coerce in place; nested plain objects and arrays are walked too, and circular references are visited once.
- **Returns:** The same `object`; non-string values, partly numeric strings such as `"12abc"` or `"1,000"`, strings whose number would not be finite, and integers beyond `Number.MAX_SAFE_INTEGER` stay unchanged.
- **Throws:** `TypeError` when `object` is not an object or array, or when a value to convert is read-only, as in a frozen object.

### coerceObjectIntegers(object)

Converts the whole-integer string values in an object, such as `"002"` or `"-7"`, to `Number` with `parseInt`.

- **Parameters:**
  - `object` (Object|Array): Object to coerce in place; nested plain objects and arrays are walked too, and circular references are visited once.
- **Returns:** The same `object`; integers beyond `Number.MAX_SAFE_INTEGER` and all other values stay unchanged.
- **Throws:** `TypeError` when `object` is not an object or array, or when a value to convert is read-only, as in a frozen object.

### coerceObjectStrings(object)

Converts every value in an object to a string with `castString`.

- **Parameters:**
  - `object` (Object|Array): Object to coerce in place; nested plain objects and arrays are walked too, and circular references are visited once.
- **Returns:** The same `object`; `null` and `undefined` become `""`, and other objects such as a `Date` are serialized as one value.
- **Throws:** `TypeError` when `object` is not an object or array, or when a value to convert is read-only, as in a frozen object.

### getChangedValues(original, updated)

Collects added and changed fields from `updated`. Compares nested plain objects field by field.

- **Parameters:**
  - `original` (Object): Plain object with the previous values.
  - `updated` (Object): Plain object with the new values. Both inputs must be acyclic. Only own enumerable string keys are compared.
- **Returns:** A `ChangedValues` object with the new values, or `{}` if nothing changed. Changed arrays appear in full. Deleted fields are omitted.
- **Throws:** `TypeError` if either input is not a plain object.

### findNodeByKey(node, key, expectedValue)

Searches a nested object depth-first for the first node that owns `key`.

- **Parameters:**
  - `node` (Object): Tree to search; circular references are visited once.
  - `key` (String): Property name to find.
  - `expectedValue` (Any): Value the node's `key` must equal by `Object.is`, so `NaN` matches `NaN` and `-0` does not match `0`; `null`, `false`, `0` and `""` count as given. Omitted means any value.
- **Returns:** The matching node, or `null` if not found.

### waitForProperty(object, property, timeoutMs, intervalMs = 100)

Polls `object` until it owns `property`, then resolves with the property's value. Rejects after `timeoutMs` milliseconds.

- **Parameters:**
  - `object` (Object): Object to watch.
  - `property` (String): Property name to wait for.
  - `timeoutMs` (Number): Maximum wait time in milliseconds.
  - `intervalMs` (Number): Poll interval in milliseconds.
- **Returns:** `Promise` resolving to the property's value.
- **Throws:** When the property does not appear within `timeoutMs`, and `RangeError` when `timeoutMs` is not a positive number.

### shuffleObject(object)

Returns a new object with the same entries in random order.

- **Parameters:**
  - `object` (Object): Source object.
- **Returns:** New object with the same keys/values in shuffled order; integer-like keys such as `"1"` always come first in ascending order.

### deepFreeze(value)

Freezes a value and everything reachable from it, whatever the type.

- **Parameters:**
  - `value` (Any): Value to freeze in place. Primitives are returned untouched.
- **Returns:** The same `value`.

### unwrapDefault(value)

Peels nested `default` exports off a module object.

- **Parameters:**
  - `value` (Any): Value to unwrap. Only an object with a truthy `__esModule` or a real module namespace is unwrapped; any other value, a plain `{default: ...}` object included, comes back untouched, and a circular `default` chain stops at the first repeated object.
- **Returns:** The innermost value.

## Cookies

### cookiesFromResponse(response, {decodeValues = false} = {})

Parses the `Set-Cookie` headers of a response into a flat `{name: value}` map with `set-cookie-parser`.

- **Parameters:**
  - `response` (Object): Response-like object with parsed headers: a Node `http` response, a fetch response, or anything with `headers["set-cookie"]`.
  - `options.decodeValues` (Boolean): Whether to URL-decode cookie values. Default `false`.
- **Returns:** Prototype-less map of cookie name → value; for a repeated name the last value wins.

### cookiesToHeader(cookies)

Serializes a `{name: value}` map into a `Cookie:` header string of `name=value` pairs joined with `"; "`.

- **Parameters:**
  - `cookies` (Object): Map of cookie name → value; `null` and `undefined` values are skipped.
- **Returns:** Cookie header string, or `""` for empty or missing input.

### cookiesFromHeader(header)

Parses a single `Cookie:` header string into a `{name: value}` map.

- **Parameters:**
  - `header` (String): Cookie header value; pieces without `=` are skipped, and `=` inside a value is kept.
- **Returns:** Prototype-less map of cookie name → value, empty for empty input; for a repeated name the first value wins.

## HTTP Helpers

### isTransientHttpStatus(httpStatus)

Flags HTTP status codes worth retrying.

- **Parameters:**
  - `httpStatus` (Number|null|undefined): Status code to inspect.
- **Returns:** `Boolean`; `true` for a missing or `NaN` status, `100`, `402`, `407`, `460-469` and anything `≥ 500`.

### getResponseError(error, limit = 200)

Extracts a short error description from an HTTP error-like object. It prefers `error.response.status|error.response.data`, then `error.response.data`, then `error.message`.

- **Parameters:**
  - `error` (Any): Error from an HTTP client; a non-string response body and a value without `message`, such as a thrown string, are converted with `castString`.
  - `limit` (Number): Maximum length of the returned string. Default `200`.
- **Returns:** Error description, trimmed first and then cut to at most `limit` characters.

## Proxy Helpers

### normalizeProxy(proxy, protocol = "http")

Normalizes a proxy string into a canonical `protocol://[user:pass@]host:port` URL.

- **Parameters:**
  - `proxy` (String): Source proxy string in one of these formats:
    - `host:port`
    - `host:port:user:pass` (auth appended)
    - `user:pass:host:port` (auth prepended; auto-detected via numeric port pattern)
    - `host:portStart:portEnd:user:pass` (random port in range, inclusive)
    - `user:pass:host:portStart:portEnd` (auth prepended, random port in range)
    - `user:pass@host:port`
    - `user:pass@host:portStart:portEnd` (random port in range)
    - Any of the above prefixed with `scheme://` (`http`, `https`, `socks5`, `socks5h`, …)
    - `host` may be an IPv4 address, a domain name, or an IPv6 address in brackets such as `[2001:db8::1]`
  - `protocol` (String): Default protocol when none is present in the input.
- **Returns:** Canonical proxy URL with a lowercase scheme; input in an unknown format comes back as-is with `protocol://` in front, and empty or missing input gives `null`.

### parseProxy(proxy, protocol = "http")

Normalizes `proxy` with `normalizeProxy`, then splits it into structured fields.

- **Parameters:**
  - `proxy` (String): Source proxy string.
  - `protocol` (String): Default protocol when none is present in the input.
- **Returns:** `{protocol, host, port?, auth?: {username, password}}`, or `null` for empty input; an IPv6 `host` comes without brackets and `port` is left out when the input has no numeric port.

### proxyValue(rawProxy, replacements = {}, {throwOnEmpty = false, throwOnUnfilled = false} = {})

Picks a random proxy from a newline-separated list, normalizes it, and applies placeholder substitution.

- **Parameters:**
  - `rawProxy` (String): Newline-separated proxy list.
  - `replacements` (Object): Placeholder values keyed by placeholder name; every `{KEY}` takes the function's return value, or `String(value)` for any other value, inserted literally. `{SESSION}` is built in:
    - If `SESSION` is not provided, it is autofilled with a non-secure `randomHex(8)`.
    - If `SESSION` is a function, the function is called per invocation.
    - Any other `SESSION` value is a seed, replaced via `hexFromSeed(String(SESSION), 8)` (deterministic).
  - `options.throwOnEmpty` (Boolean): Throw when the list is empty instead of returning `null`. Default `false`.
  - `options.throwOnUnfilled` (Boolean): Throw when a `{...}` placeholder is left in the final URL instead of keeping it as is. Default `false`.
- **Returns:** Final proxy URL string, or `null` if the list is empty and `throwOnEmpty` is `false`.
- **Throws:** `Error` when the list is empty and `throwOnEmpty` is `true`, or when a placeholder is left unfilled and `throwOnUnfilled` is `true`; the message names the placeholder.

## Cache

### new MemoryStore({max = 1000, ttlMs = 0} = {})

Stores key-value pairs in memory. When the store fills up, it removes expired entries first, then the least recently used entry.

- **Parameters:**
  - `options.max` (Number): Maximum live entries. Defaults to `1000`.
  - `options.ttlMs` (Number|Function): Lifetime in milliseconds or a function that supplies it on each write. The default `0` keeps entries until removal.
- **Returns:** A `MemoryStore` whose `size` counts live entries.
- **Throws:** `RangeError` if `max` is not a positive safe integer or a fixed `ttlMs` is not a non-negative safe integer.

#### set(cacheKey, cacheValue, {ttlMs} = {})

Writes or replaces an entry and marks it as most recently used.

- **Parameters:**
  - `cacheKey` (Any): Entry key. Objects match by reference.
  - `cacheValue` (Any): Value to store, including `undefined`.
  - `options.ttlMs` (Number): Overrides the lifetime for this write. Zero disables expiration.
- **Returns:** The store.
- **Throws:** `RangeError` if the lifetime is not a non-negative safe integer.

#### get(cacheKey)

Reads an entry and marks it as most recently used without extending its lifetime.

- **Parameters:**
  - `cacheKey` (Any): Entry key.
- **Returns:** The stored value, or `undefined` for a missing or expired entry.

#### peek(cacheKey)

Reads an entry without changing its lifetime or position.

- **Parameters:**
  - `cacheKey` (Any): Entry key.
- **Returns:** The stored value, or `undefined` for a missing or expired entry.

#### has(cacheKey)

Checks for an entry without changing its lifetime or position.

- **Parameters:**
  - `cacheKey` (Any): Entry key.
- **Returns:** `true` if the entry exists and has not expired.

#### delete(cacheKey)

Removes one entry.

- **Parameters:**
  - `cacheKey` (Any): Entry key.
- **Returns:** `true` if the store removed a live entry.

#### clear()

Removes all entries.
