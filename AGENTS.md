# Architecture

- **One function per file.** Every exported function lives in its own file under `src/general/` or `src/node/`, named exactly after the function. A function that needs a sibling imports it by path, never through a barrel — that is what keeps the module graph shakeable.
- **Exports.** Use only re-exports in `src/general.ts` and `src/node.ts`. Re-export each named return type beside its function.
- **Dependencies.** `src/node/` may import from `src/general/`, never the reverse. Keep Node.js APIs, Node.js types and Web Crypto out of `src/general/`.
- **Shared internals.** Use `src/helpers/general.ts` or `src/helpers/node.ts` for code shared within the matching entry. Keep helpers private. To avoid cycles, never import from the barrels, `src/general/` or `src/node/` inside helpers.
- **Build changes.** Check `tsdown.config.ts`, the `exports` field in `package.json` and `tests/build.test.ts`. Preserve ESM and CommonJS support, type declarations and the two public entry points.
- **Tests.** Name test files `*.test.ts`. Run `pnpm run typecheck` and `pnpm test`. After changing exports, run `pnpm run build` before `pnpm test`.
- **`docs`** — Usage reference, not a design doc. Function order in `src` mirrors the section order here, and each new function is added to source, docs, and tests in the same position.
    - One entry per exported function: **at most two sentences** saying what it does, then the `Parameters` / `Returns` (and `Throws` when it applies) list. One sentence naming the target when a function only delegates.
    - Edge-case behaviour — defaults, coercion, empty or nullish input, failure fallbacks — goes inside the relevant `Parameters` / `Returns` / `Throws` line, never as extra prose.
    - A function that returns nothing gets no `Returns` line at all. Async ones keep it, so the reader knows to await.
    - In an entry, never write rationale, trade-offs, implementation notes, environment caveats, warnings, "prefer X instead" advice, comparisons to other functions, type-by-type breakdowns, or examples.
    - Section intros are optional and capped at two sentences; omit them when the heading already says it. A security note that holds for every function in a section, such as which random family suits tokens, goes in that intro once.

- **`MIGRATION.md`** — Write or update it only when the user asks.

# Key Conventions

- **Check references first.** Before proposing, adding or changing a function, class or method, check the applicable standards, JavaScript built-ins and official Node.js recommendations. Where they leave a choice, compare the docs, source and tests of widely used, maintained libraries that solve the same problem. Follow the pattern they share. If they differ, choose the approach that best fits this project's conventions and briefly explain why.
- **API shape.** Match the reference's naming, parameter order and types, options, defaults, return values, error handling and edge cases. Follow its algorithm and output format. Test against a published reference value or test vector whenever one exists.
- **Compatibility.** Breaking existing callers is never a reason to keep a non-standard API. Before a change that invalidates stored data (password hashes, persisted hashes, IDs, seeded outputs or file formats), warn the user explicitly and prominently.
- **Parameters:** required values are positional. A boolean always goes in a trailing options object. One optional value that reads clearly without its name (an encoding, a length, a start/end pair) may stay positional; every further optional value joins the options object.
- **Types.** Each signature must accept exactly what its `docs` entry lists. Update both together. In tests, cast deliberately invalid arguments with `as never`. Describe external types structurally in public signatures so consumers can resolve them. Keep `Exception` callable with and without `new`.
- **Naming:** durations are milliseconds and end in `Ms`; `cast<Type>` returns a new value, while `coerceObject<Types>` mutates the object in place, nested plain objects and arrays included. New test code follows the naming rules too; existing test names stay as they are and are never proposed for renaming.
- **es-toolkit boundary:** never export a function `es-toolkit` already provides — check there before adding to the public surface. Exception: the `random*` and `secureRandom*` families keep the same members, so a `random*` function stays even when es-toolkit has it, and `sleep` stays beside es-toolkit's `delay`. The rule inverts for internals: inside our own functions, use `es-toolkit` rather than hand-rolling the same logic.
- **es-toolkit imports.** Use named imports from strict category paths. Only when strict lacks a function, use a default import from its individual `compat` subpath.
- **Simple over exhaustive:** prefer one general rule over a branch per type or edge case; do not propose implementations that must special-case every input kind.

# Protected Doc Lines

Keep these lines in `docs` as written and leave them out of every cleanup proposal, even where a docs rule above would cut them:

- `promiseSilent`: the fire-and-forget use-case sentence.
- `isBlank`: the note that it uses es-toolkit's `isEmpty` for everything except the kinds it lists.
- `shuffleString`: the `(Fisher-Yates)` algorithm name.
- `normalizeProxy`: the note that the auth-first order is auto-detected via the numeric port pattern.
- `bcryptHash`: the `preHash` note that inputs over bcrypt's 72-byte limit stay distinct.
- `bcryptVerify`: the `dummy` note that the call costs the same as a real check, and the `Throws` note that input over 72 bytes does not throw.
