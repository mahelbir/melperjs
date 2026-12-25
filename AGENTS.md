## Architecture

- **One function per file.** Every exported function lives in its own file under `src/general/` or `src/node/`, named exactly after the function. A function that needs a sibling imports it by path, never through a barrel — that is what keeps the module graph shakeable.
- **`src/general.ts`** — Barrel for general-purpose utilities. Re-export lines only, no logic; a named type for a returned object is re-exported beside its function, so consumers can name it. No Node.js APIs anywhere under `src/general/`, types included, and no Web Crypto (`globalThis.crypto`) either.
- **`src/node.ts`** — Barrel for Node.js-only utilities. Files under `src/node/` may import from `src/general/`, never the reverse.
- **`src/helpers/general.ts`, `src/helpers/node.ts`** — internals for the matching entry — constants, patterns, module-level state. Never re-exported from the package, and they never import from a barrel or from `src/general/` and `src/node/`, so no import cycle can form.
- **Dual-format build:** tsdown (Rolldown) runs in `unbundle` mode over `src/**/*.ts`, so `dist` mirrors `src` file for file, with a declaration file beside each output. `exports` gates the published `dist` to the two barrels, so `dist` layout is free to change.
- **`tests`** — Node's built-in `node:test` runner; only `*.test.ts` files are picked up (other files in `tests` are skipped automatically and can hold shared helpers/fixtures). Node strips the types without checking them, so run `pnpm run typecheck` beside `pnpm test`. Tests import from `src` directly, except `tests/build.test.ts`, which checks `dist` against `src`: it skips when `dist` is missing and fails when it is stale, so run `pnpm run build` after changing exports.
- **`docs`** — Usage reference, not a design doc. Function order in `src` mirrors the section order here, and each new function is added to source, docs, and tests in the same position.
    - One entry per exported function: **at most two sentences** saying what it does, then the `Parameters` / `Returns` (and `Throws` when it applies) list. One sentence naming the target when a function only delegates.
    - Edge-case behaviour — defaults, coercion, empty or nullish input, failure fallbacks — goes inside the relevant `Parameters` / `Returns` / `Throws` line, never as extra prose.
    - A function that returns nothing gets no `Returns` line at all. Async ones keep it, so the reader knows to await.
    - In an entry, never write rationale, trade-offs, implementation notes, environment caveats, warnings, "prefer X instead" advice, comparisons to other functions, type-by-type breakdowns, or examples.
    - Section intros are optional and capped at two sentences; omit them when the heading already says it. A security note that holds for every function in a section, such as which random family suits tokens, goes in that intro once.

- **`MIGRATION.md`** — one file at the repo root with one section per major upgrade, such as "v17 → v18", newest section on top. Write or update it only when the user asks.

## Key Conventions

- **API shape:** defaults and signatures follow the standard or the common practice of Node and popular libraries; breaking existing callers is never a reason to keep a non-standard shape. A change that invalidates data users have already stored (password hashes, persisted hashes, IDs or seeded outputs, file formats) is a different class: warn the user about it explicitly and prominently before making it.
- **Parameters:** required values are positional. A boolean always goes in a trailing options object. One optional value that reads clearly without its name (an encoding, a length, a start/end pair) may stay positional; every further optional value joins the options object.
- **Types:** a signature accepts what its `docs` entry lists and nothing wider, so change the two together; a test that passes a wrong type on purpose casts that argument with `as never`. Write the shapes of other packages out structurally in a public signature, because an imported type breaks for consumers who cannot resolve it. `Exception` stays a function merged with a `declare class`, because callers use it with and without `new`.
- **Naming:** durations are milliseconds and end in `Ms`; `cast<Type>` returns a new value, while `coerceObject<Types>` mutates the object in place, nested plain objects and arrays included. New test code follows the naming rules too; existing test names stay as they are and are never proposed for renaming.
- **es-toolkit boundary:** never export a function `es-toolkit` already provides — check there before adding to the public surface. Exception: the `random*` and `secureRandom*` families keep the same members, so a `random*` function stays even when es-toolkit has it, and `sleep` stays beside es-toolkit's `delay`. The rule inverts for internals: inside our own functions, use `es-toolkit` rather than hand-rolling the same logic.
- **es-toolkit imports:** prefer strict; fall back to `compat` only when a function isn't in strict. Strict functions use the normal named/category import (`import { camelCase } from "es-toolkit/string"`). Compat functions use a per-function subpath default import (`import isEmpty from "es-toolkit/compat/isEmpty"`).
- **IMPORTANT, check a reference first:** before writing a new function or changing an existing one, look at how established projects and standards implement it (reference code, RFCs, published test vectors) and match their algorithm, defaults and output format; add a test against a known reference value when one exists.
- **Simple over exhaustive:** prefer one general rule over a branch per type or edge case; do not propose implementations that must special-case every input kind.

## Protected Doc Lines

Keep these lines in `docs` as written and leave them out of every cleanup proposal, even where a docs rule above would cut them:

- `promiseSilent`: the fire-and-forget use-case sentence.
- `isBlank`: the note that it uses es-toolkit's `isEmpty` for everything except the kinds it lists.
- `shuffleString`: the `(Fisher-Yates)` algorithm name.
- `normalizeProxy`: the note that the auth-first order is auto-detected via the numeric port pattern.
- `bcryptHash`: the `preHash` note that inputs over bcrypt's 72-byte limit stay distinct.
- `bcryptVerify`: the `dummy` note that the call costs the same as a real check, and the `Throws` note that input over 72 bytes does not throw.