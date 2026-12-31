import {describe, it, after, mock} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";
import bcrypt from "bcryptjs";

import {
    secureRandomBoolean,
    secureRandomString,
    secureRandomHex,
    secureRandomInteger,
    secureRandomFloat,
    secureRandomUuid,
    secureRandomWeighted,
    secureRandomElement,
    executeCommand,
    hostIp,
    gitVersion,
    createNumberedDirs,
    hash,
    md5,
    sha256,
    isSameSecret,
    encodeBase64,
    decodeBase64,
    bcryptHash,
    bcryptVerify,
    readJsonFile,
    readJsonFileSync,
    writeJsonFile,
    writeJsonFileSync,
    clearDir,
    delaySync
} from "../src/node.ts";
import type {CommandResult} from "../src/node.ts";


const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "melperjs-tests-"));
after(async () => {
    await fsp.rm(tmpRoot, {recursive: true, force: true});
});

const tmpPath = (name: string) => path.join(tmpRoot, `${name}-${crypto.randomUUID()}`);


describe("secureRandomBoolean", () => {
    it("returns a boolean", () => {
        assert.equal(typeof secureRandomBoolean(), "boolean");
    });

    it("produces both values across many samples", () => {
        const seen = new Set();
        for (let i = 0; i < 200 && seen.size < 2; i++) seen.add(secureRandomBoolean());
        assert.equal(seen.size, 2);
    });
});


describe("secureRandomString", () => {
    it("respects length and default charset", () => {
        const s = secureRandomString(32);
        assert.equal(s.length, 32);
        assert.match(s, /^[a-z0-9]+$/);
    });

    it("includes numbers by default", () => {
        assert.match(secureRandomString(1000), /[0-9]/);
    });

    it("excludes numbers when numbers=false", () => {
        assert.match(secureRandomString(40, {numbers: false}), /^[a-z]+$/);
    });

    it("can produce uppercase letters when requested", () => {
        let hasUpper = false;
        for (let i = 0; i < 30 && !hasUpper; i++) {
            if (/[A-Z]/.test(secureRandomString(50, {uppercase: true}))) hasUpper = true;
        }
        assert.ok(hasUpper);
    });

    it("rejects a fractional or invalid length instead of looping forever", () => {
        for (const length of [2.5, -1, NaN, undefined]) {
            assert.throws(() => secureRandomString(length as never), RangeError);
            assert.throws(() => secureRandomHex(length as never), RangeError);
        }
    });
});


describe("secureRandomHex / secureRandomInteger", () => {
    it("secureRandomHex returns only hex chars of the requested length", () => {
        const h = secureRandomHex(24);
        assert.equal(h.length, 24);
        assert.match(h, /^[0-9a-f]+$/);
    });

    it("secureRandomInteger returns an integer in [min, max)", () => {
        for (let i = 0; i < 100; i++) {
            const n = secureRandomInteger(10, 20);
            assert.ok(Number.isInteger(n));
            assert.ok(n >= 10 && n < 20);
        }
    });
});


describe("secureRandomFloat", () => {
    it("returns a fractional number in [min, max) and treats one argument as max", () => {
        const floatValues = new Set();
        for (let i = 0; i < 100; i++) {
            const floatValue = secureRandomFloat(1.5, 2.5);
            assert.ok(floatValue >= 1.5 && floatValue < 2.5);
            floatValues.add(floatValue);
            const singleBoundValue = secureRandomFloat(3);
            assert.ok(singleBoundValue >= 0 && singleBoundValue < 3);
        }
        assert.ok(floatValues.size > 90);
    });

    it("rejects bounds that are not finite numbers or are not increasing", () => {
        assert.throws(() => secureRandomFloat("1" as never, 2), TypeError);
        assert.throws(() => secureRandomFloat(0, Infinity), TypeError);
        assert.throws(() => secureRandomFloat(2, 2), RangeError);
    });
});


describe("secureRandomUuid", () => {
    it("returns a UUID with dashes by default", () => {
        const id = secureRandomUuid();
        assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it("strips dashes when requested", () => {
        const id = secureRandomUuid({useDashes: false});
        assert.equal(id.length, 32);
        assert.match(id, /^[0-9a-f]{32}$/);
    });
});


describe("secureRandomWeighted / secureRandomElement", () => {
    it("secureRandomWeighted can return every key in an equally weighted dict", () => {
        const dict = {a: 1, b: 1, c: 1};
        const seen = new Set();
        for (let i = 0; i < 200 && seen.size < 3; i++) seen.add(secureRandomWeighted(dict));
        assert.equal(seen.size, 3);
    });

    it("secureRandomWeighted returns undefined for falsy input", () => {
        assert.equal(secureRandomWeighted(null), undefined);
        assert.equal(secureRandomWeighted(undefined), undefined);
    });

    it("secureRandomWeighted picks fractional weights in proportion", () => {
        const pickCounts = {a: 0, b: 0};
        for (let i = 0; i < 2000; i++) pickCounts[secureRandomWeighted({a: 0.3, b: 0.7}) as "a" | "b"]++;
        assert.ok(pickCounts.a > 400 && pickCounts.a < 800);
        assert.throws(() => secureRandomWeighted({a: 0}), RangeError);
    });

    it("secureRandomElement returns an array element", () => {
        const arr = ["x", "y", "z"];
        for (let i = 0; i < 20; i++) {
            assert.ok(arr.includes(secureRandomElement(arr) as string));
        }
    });

    it("secureRandomElement returns a value when given an object", () => {
        const obj = {a: 1, b: 2, c: 3};
        for (let i = 0; i < 20; i++) {
            assert.ok([1, 2, 3].includes(secureRandomElement(obj) as number));
        }
    });

    it("secureRandomElement returns undefined for empty/missing input", () => {
        assert.equal(secureRandomElement([]), undefined);
        assert.equal(secureRandomElement({}), undefined);
        assert.equal(secureRandomElement(null), undefined);
        assert.equal(secureRandomElement(undefined), undefined);
    });
});


describe("executeCommand", () => {
    it("resolves with the pid, exit code and trimmed output", async () => {
        const commandResult = await executeCommand("node -e \"console.log(' hello '); console.error('warning')\"");
        assert.equal(typeof commandResult.pid, "number");
        assert.equal(commandResult.exitCode, 0);
        assert.equal(commandResult.stdout, "hello");
        assert.equal(commandResult.stderr, "warning");
    });

    it("rejects on a non-zero exit with the result attached", async () => {
        await assert.rejects(
            executeCommand("node -e \"console.error('boom'); process.exit(3)\""),
            (error: Error & {result: CommandResult}) => {
                assert.equal(typeof error.result.pid, "number");
                assert.equal(error.result.exitCode, 3);
                assert.equal(error.result.stderr, "boom");
                return true;
            }
        );
    });

    it("resolves on a non-zero exit when throwOnNonZeroExitCode is false", async () => {
        const commandResult = await executeCommand("node -e \"console.log('partial'); process.exit(2)\"", {throwOnNonZeroExitCode: false});
        assert.equal(commandResult.exitCode, 2);
        assert.equal(commandResult.stdout, "partial");
    });

    it("still rejects when the command is killed and throwOnNonZeroExitCode is false", async () => {
        await assert.rejects(
            executeCommand("kill -TERM $$", {throwOnNonZeroExitCode: false}),
            (error: Error & {result: CommandResult}) => {
                assert.equal(error.result.exitCode, null);
                return true;
            }
        );
    });

    it("accepts output larger than Node's 1 MiB default buffer", async () => {
        const commandResult = await executeCommand("node -e \"process.stdout.write('x'.repeat(2 * 1024 * 1024))\"");
        assert.equal(commandResult.stdout.length, 2 * 1024 * 1024);
    });
});


describe("hostIp", () => {
    it("returns a string (IP or 127.0.0.1 fallback)", () => {
        const ip = hostIp();
        assert.equal(typeof ip, "string");
        assert.match(ip, /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/);
    });

    it("skips internal, IPv6 and private addresses and returns the first public IPv4", (t) => {
        t.after(() => mock.restoreAll());
        mock.method(os, "networkInterfaces", () => ({
            lo: [{address: "127.0.0.1", family: "IPv4", internal: true}],
            docker0: [{address: "172.17.0.1", family: "IPv4", internal: false}],
            eth0: [
                {address: "2001:db8::1", family: "IPv6", internal: false},
                {address: "10.0.0.5", family: "IPv4", internal: false},
                {address: "203.0.113.7", family: 4, internal: false}
            ],
            tailscale0: [{address: "100.64.0.9", family: "IPv4", internal: false}]
        }));
        assert.equal(hostIp(), "203.0.113.7");
    });

    it("falls back to 127.0.0.1 when only private addresses exist", (t) => {
        t.after(() => mock.restoreAll());
        mock.method(os, "networkInterfaces", () => ({
            eth0: [
                {address: "192.168.1.20", family: "IPv4", internal: false},
                {address: "169.254.10.1", family: "IPv4", internal: false},
                {address: "198.18.0.1", family: "IPv4", internal: false},
                {address: "240.0.0.1", family: "IPv4", internal: false}
            ]
        }));
        assert.equal(hostIp(), "127.0.0.1");
    });

    it("skips every reserved range from its first to its last address and nothing beside it", (t) => {
        t.after(() => mock.restoreAll());
        const resolveHostIp = (address: string) => {
            mock.method(os, "networkInterfaces", () => ({eth0: [{address, family: "IPv4", internal: false}]}));
            return hostIp();
        };
        const reservedRanges = [
            ["0.0.0.0", "0.255.255.255"],
            ["10.0.0.0", "10.255.255.255"],
            ["100.64.0.0", "100.127.255.255"],
            ["127.0.0.0", "127.255.255.255"],
            ["169.254.0.0", "169.254.255.255"],
            ["172.16.0.0", "172.31.255.255"],
            ["192.0.0.0", "192.0.0.255"],
            ["192.168.0.0", "192.168.255.255"],
            ["198.18.0.0", "198.19.255.255"],
            ["240.0.0.0", "255.255.255.255"]
        ];
        for (const reservedAddress of reservedRanges.flat()) {
            assert.equal(resolveHostIp(reservedAddress), "127.0.0.1", reservedAddress);
        }
        const publicNeighbours = [
            "1.0.0.0", "9.255.255.255", "11.0.0.0", "100.63.255.255", "100.128.0.0", "126.255.255.255", "128.0.0.0", "169.253.255.255", "169.255.0.0",
            "172.15.255.255", "172.32.0.0", "191.255.255.255", "192.0.1.0", "192.167.255.255", "192.169.0.0", "198.17.255.255", "198.20.0.0"
        ];
        for (const publicAddress of publicNeighbours) {
            assert.equal(resolveHostIp(publicAddress), publicAddress);
        }
    });
});


describe("gitVersion", () => {
    it("returns a YYMMDD.HHMM string inside a git repository", async () => {
        assert.match(await gitVersion(), /^\d{6}\.\d{4}$/);
    });

    it("shifts the version to the given timeZone", async () => {
        const utcVersion = await gitVersion();
        const shiftedVersion = await gitVersion({timeZone: "Etc/GMT-12"});
        assert.match(shiftedVersion, /^\d{6}\.\d{4}$/);
        assert.notEqual(shiftedVersion, utcVersion);
    });

    it("returns fallbackVersion outside a git repository and rejects without it", async (t) => {
        const outsideDir = tmpPath("no-git");
        await fsp.mkdir(outsideDir, {recursive: true});
        const originalDir = process.cwd();
        process.chdir(outsideDir);
        t.after(() => process.chdir(originalDir));
        assert.equal(await gitVersion({fallbackVersion: "1.0"}), "1.0");
        await assert.rejects(gitVersion());
    });

    it("rejects an invalid timeZone", async () => {
        await assert.rejects(gitVersion({timeZone: "Mars/Base"}), RangeError);
    });

    it("formats the commit time of HEAD, in UTC by default", async (t) => {
        const repositoryDir = tmpPath("git");
        await fsp.mkdir(repositoryDir, {recursive: true});
        const runGit = (...gitArguments: string[]) => execFileSync("git", gitArguments, {
            cwd: repositoryDir,
            env: {
                ...process.env,
                GIT_AUTHOR_NAME: "test",
                GIT_AUTHOR_EMAIL: "test@example.com",
                GIT_COMMITTER_NAME: "test",
                GIT_COMMITTER_EMAIL: "test@example.com",
                GIT_COMMITTER_DATE: "2023-11-14T22:13:20Z"
            },
            stdio: "ignore"
        });
        runGit("init");
        runGit("-c", "commit.gpgsign=false", "commit", "--allow-empty", "--no-verify", "-m", "test");
        const originalDir = process.cwd();
        process.chdir(repositoryDir);
        t.after(() => process.chdir(originalDir));
        assert.equal(await gitVersion(), "231114.2213");
        assert.equal(await gitVersion({timeZone: "Europe/Istanbul"}), "231115.0113");
    });
});


describe("createNumberedDirs", () => {
    it("creates the parent directory and numbered subdirectories", async () => {
        const dir = tmpPath("numdir");
        await createNumberedDirs(dir, 0, 4);
        assert.ok(fs.existsSync(dir));
        for (let i = 0; i <= 4; i++) {
            assert.ok(fs.existsSync(path.join(dir, i.toString())));
        }
    });

    it("rejects bounds that are not safe integers or are reversed, before creating anything", async () => {
        const dir = tmpPath("numdir-invalid");
        await assert.rejects(createNumberedDirs(dir, "1" as never, "3" as never), TypeError);
        await assert.rejects(createNumberedDirs(dir, 0.5, 3), TypeError);
        await assert.rejects(createNumberedDirs(dir, 5, 2), RangeError);
        assert.equal(fs.existsSync(dir), false);
    });

    it("creates 0 to 9 by default, along with the missing parents", async () => {
        const dir = path.join(tmpPath("numdir-nested"), "deep", "parent");
        await createNumberedDirs(dir);
        assert.deepEqual((await fsp.readdir(dir)).sort(), ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    });

    it("accepts equal bounds and keeps existing directories with their files", async () => {
        const dir = tmpPath("numdir-again");
        await createNumberedDirs(dir, 3, 3);
        assert.deepEqual(await fsp.readdir(dir), ["3"]);
        await fsp.writeFile(path.join(dir, "3", "a.txt"), "keep me");
        await createNumberedDirs(dir, 2, 3);
        assert.deepEqual((await fsp.readdir(dir)).sort(), ["2", "3"]);
        assert.equal(await fsp.readFile(path.join(dir, "3", "a.txt"), "utf8"), "keep me");
    });
});


describe("hash / md5 / sha256", () => {
    it("hash matches Node's crypto output", () => {
        const expected = crypto.createHash("sha1").update("abc").digest("hex");
        assert.equal(hash("sha1", "abc"), expected);
    });

    it("md5 produces a 32-char hex digest", () => {
        const digest = md5("hello");
        assert.equal(digest.length, 32);
        assert.match(digest, /^[0-9a-f]{32}$/);
        assert.equal(digest, "5d41402abc4b2a76b9719d911017c592");
    });

    it("sha256 produces a 64-char hex digest", () => {
        const digest = sha256("hello");
        assert.equal(digest.length, 64);
        assert.match(digest, /^[0-9a-f]{64}$/);
    });

    it("keeps the leading length characters when length is given", () => {
        assert.equal(hash("sha1", "abc", 7), hash("sha1", "abc").slice(0, 7));
        assert.equal(md5("hello", 10), "5d41402abc");
        assert.equal(sha256("hello", 10), sha256("hello").slice(0, 10));
    });

    it("returns the full digest for a nullish length and rejects other invalid lengths", () => {
        assert.equal(md5("hello", null), md5("hello"));
        for (const length of [0, -2, 2.5, "10"]) {
            assert.throws(() => md5("hello", length as never), RangeError);
        }
    });
});


describe("isSameSecret", () => {
    it("compares UTF-8 strings with the exact bytes of a view", () => {
        const secretBytes = Uint8Array.of(0, 0xc3, 0xa7, 0).subarray(1, 3);
        assert.equal(isSameSecret("ç", secretBytes), true);
        assert.equal(isSameSecret(Buffer.from("ç"), "ç"), true);
        assert.equal(isSameSecret("", new Uint8Array()), true);
    });

    it("returns false for mismatches and rejects coercion of invalid secrets", () => {
        assert.equal(isSameSecret("abc", "abd"), false);
        assert.equal(isSameSecret("short", "longer"), false);
        assert.equal(isSameSecret(undefined, ""), false);
        assert.equal(isSameSecret(["abc"], "abc"), false);
        assert.equal(isSameSecret("abc", null as never), false);
    });
});

describe("encodeBase64 / decodeBase64", () => {
    it("round-trips utf-8 strings", () => {
        const encoded = encodeBase64("merhaba dünya");
        assert.equal(decodeBase64(encoded), "merhaba dünya");
    });

    it("encodes ASCII the same way Buffer does", () => {
        assert.equal(encodeBase64("abc"), "YWJj");
        assert.equal(decodeBase64("YWJj"), "abc");
    });

    it("respects the encoding parameter", () => {
        assert.equal(decodeBase64("YWJj", "hex"), "616263");
    });

    it("encodes to the URL-safe alphabet without padding when urlSafe is true", () => {
        assert.equal(encodeBase64("hi?>"), "aGk/Pg==");
        assert.equal(encodeBase64("hi?>", {urlSafe: true}), "aGk_Pg");
    });

    it("decodes URL-safe, unpadded and line-wrapped input", () => {
        assert.equal(decodeBase64("aGk_Pg"), "hi?>");
        assert.equal(decodeBase64("YWI"), "ab");
        assert.equal(decodeBase64("YW\nJj\r\n"), "abc");
    });

    it("throws a SyntaxError for invalid input unless throwOnError is false", () => {
        assert.throws(() => decodeBase64("not base64!!"), SyntaxError);
        assert.throws(() => decodeBase64("YWJjZ"), SyntaxError);
        assert.throws(() => decodeBase64("YW=Jj"), SyntaxError);
        assert.throws(() => decodeBase64("YWI=="), SyntaxError);
        assert.throws(() => decodeBase64("a+b_"), SyntaxError);
        assert.throws(() => decodeBase64("YW Jj"), SyntaxError);
        assert.equal(typeof decodeBase64("not base64!!", "utf8", {throwOnError: false}), "string");
    });
});


describe("bcryptHash / bcryptVerify", () => {
    it("returns promises", async () => {
        const hashPromise = bcryptHash("password", {strength: 4});
        assert.ok(hashPromise instanceof Promise);
        const verifyPromise = bcryptVerify("password", await hashPromise);
        assert.ok(verifyPromise instanceof Promise);
        assert.equal(await verifyPromise, true);
    });

    it("verifies a correct plaintext+key against its hash", async () => {
        const hashed = await bcryptHash("password", {key: "secret", strength: 4});
        assert.equal(await bcryptVerify("password", hashed, {key: "secret"}), true);
    });

    it("rejects a wrong plaintext or wrong key", async () => {
        const hashed = await bcryptHash("password", {key: "secret", strength: 4});
        assert.equal(await bcryptVerify("password", hashed, {key: "wrong"}), false);
        assert.equal(await bcryptVerify("nope", hashed, {key: "secret"}), false);
    });

    it("distinguishes long passwords that would collide under raw bcrypt (preHash=true)", async () => {
        const long = "a".repeat(75);
        const longerSuffix = long + "different";
        const h1 = await bcryptHash(long, {strength: 4});
        const h2 = await bcryptHash(longerSuffix, {strength: 4});
        assert.equal(await bcryptVerify(long, h1), true);
        assert.equal(await bcryptVerify(longerSuffix, h2), true);
        assert.equal(await bcryptVerify(long, h2), false);
        assert.equal(await bcryptVerify(longerSuffix, h1), false);
    });

    it("can disable pre-hashing for back-compat with preHash=false", async () => {
        const hashed = await bcryptHash("password", {key: "secret", strength: 4, preHash: false});
        assert.equal(await bcryptVerify("password", hashed, {key: "secret", preHash: false}), true);
        // Mismatched preHash flag should not verify
        assert.equal(await bcryptVerify("password", hashed, {key: "secret"}), false);
    });

    it("rejects on a missing hash when dummy is off", async () => {
        await assert.rejects(bcryptVerify("password", null));
        await assert.rejects(bcryptVerify("password", undefined));
    });

    it("resolves false instead of rejecting when dummy is set", async () => {
        assert.equal(await bcryptVerify("password", null, {dummy: 4}), false);
        assert.equal(await bcryptVerify("password", "", {dummy: 4}), false);
    });

    it("spends real bcrypt work on a missing hash so timing does not leak", async () => {
        const start = Date.now();
        await bcryptVerify("password", null, {dummy: true});
        assert.ok(Date.now() - start > 20, "dummy path returned too fast");
    });

    it("treats a number as the dummy cost factor", async () => {
        const start = Date.now();
        assert.equal(await bcryptVerify("password", null, {dummy: 4}), false);
        assert.ok(Date.now() - start < 100, "dummy ignored the requested cost factor");
    });

    it("ignores dummy when a real hash is given", async () => {
        const hashed = await bcryptHash("password", {key: "secret", strength: 4});
        assert.equal(await bcryptVerify("password", hashed, {key: "secret", dummy: 4}), true);
        assert.equal(await bcryptVerify("wrong", hashed, {key: "secret", dummy: 4}), false);
    });

    it("rejects input that is not a string", async () => {
        await assert.rejects(bcryptHash(undefined as never, {strength: 4}), TypeError);
        await assert.rejects(bcryptHash("password", {key: null as never, strength: 4}), TypeError);
        await assert.rejects(bcryptVerify(null as never, "$2b$04$abc"), TypeError);
    });

    it("refuses to hash input over 72 bytes when preHash is off but still verifies old hashes", async () => {
        const longPassword = "x".repeat(72);
        await assert.rejects(bcryptHash(longPassword, {key: "pepper", preHash: false, strength: 4}), RangeError);
        const legacyHash = await bcrypt.hash(longPassword + "pepper", 4);
        assert.equal(await bcryptVerify(longPassword, legacyHash, {key: "pepper", preHash: false}), true);
        assert.equal(await bcryptVerify(longPassword, await bcryptHash(longPassword, {strength: 4})), true);
    });
});


describe("readJsonFile / writeJsonFile (async)", () => {
    it("round-trips JSON via the async helpers", async () => {
        const file = tmpPath("data") + ".json";
        await writeJsonFile(file, {a: 1, b: [2, 3]});
        const data = await readJsonFile(file);
        assert.deepEqual(data, {a: 1, b: [2, 3]});
    });

    it("readJsonFile returns the default value when the file is missing", async () => {
        const data = await readJsonFile(tmpPath("missing") + ".json", {fallback: true});
        assert.deepEqual(data, {fallback: true});
    });

    it("readJsonFile strips a leading BOM", async () => {
        const file = tmpPath("bom") + ".json";
        await fsp.mkdir(path.dirname(file), {recursive: true});
        await fsp.writeFile(file, String.fromCharCode(0xFEFF) + "{\"a\":1}");
        assert.deepEqual(await readJsonFile(file), {a: 1});
    });

    it("readJsonFile returns defaultValue on failure and rejects when it is omitted", async () => {
        const file = tmpPath("malformed") + ".json";
        await fsp.mkdir(path.dirname(file), {recursive: true});
        await fsp.writeFile(file, "{broken");
        assert.deepEqual(await readJsonFile(file, {fallback: true}), {fallback: true});
        assert.equal(await readJsonFile(file, null), null);
        assert.equal(await readJsonFile(file, false), false);
        await assert.rejects(readJsonFile(file), SyntaxError);
        await assert.rejects(readJsonFile(tmpPath("missing") + ".json"), {code: "ENOENT"});
    });

    it("writeJsonFile indents with the space option", async () => {
        const file = tmpPath("space") + ".json";
        await writeJsonFile(file, {a: 1}, {space: 2});
        assert.equal(await fsp.readFile(file, "utf8"), "{\n  \"a\": 1\n}");
    });

    it("writeJsonFile rejects instead of throwing for values JSON cannot hold", async () => {
        const file = tmpPath("unserializable") + ".json";
        const circularValue: {self?: unknown} = {};
        circularValue.self = circularValue;
        const writePromise = writeJsonFile(file, circularValue);
        assert.ok(writePromise instanceof Promise);
        await assert.rejects(writePromise, TypeError);
        await assert.rejects(writeJsonFile(file, undefined), /cannot be serialized/);
        assert.equal(fs.existsSync(file), false);
    });
});


describe("readJsonFileSync / writeJsonFileSync", () => {
    it("round-trips JSON via the sync helpers", () => {
        const file = tmpPath("sync") + ".json";
        writeJsonFileSync(file, {x: "y"});
        assert.deepEqual(readJsonFileSync(file), {x: "y"});
    });

    it("returns the default value when the file is missing", () => {
        assert.deepEqual(readJsonFileSync(tmpPath("missing-sync") + ".json", []), []);
    });

    it("strips a BOM, throws without defaultValue and indents with space", () => {
        const file = tmpPath("sync-options") + ".json";
        writeJsonFileSync(file, {x: "y"}, {space: "\t"});
        assert.equal(fs.readFileSync(file, "utf8"), "{\n\t\"x\": \"y\"\n}");
        fs.writeFileSync(file, String.fromCharCode(0xFEFF) + "[1]");
        assert.deepEqual(readJsonFileSync(file), [1]);
        fs.writeFileSync(file, "{broken");
        assert.throws(() => readJsonFileSync(file), SyntaxError);
        assert.equal(readJsonFileSync(file, null), null);
    });

    it("writeJsonFileSync throws a clear TypeError for undefined", () => {
        assert.throws(() => writeJsonFileSync(tmpPath("sync-undefined") + ".json", undefined), /cannot be serialized/);
    });
});


describe("clearDir", () => {
    it("removes files and nested directories but keeps the root when keepDir=true", async () => {
        const dir = tmpPath("clean-keep");
        await fsp.mkdir(path.join(dir, "nested"), {recursive: true});
        await fsp.writeFile(path.join(dir, "a.txt"), "hello");
        await fsp.writeFile(path.join(dir, "nested", "b.txt"), "world");

        await clearDir(dir);

        assert.ok(fs.existsSync(dir));
        const entries = await fsp.readdir(dir);
        assert.deepEqual(entries, []);
    });

    it("removes the root directory itself when keepDir=false", async () => {
        const dir = tmpPath("clean-remove");
        await fsp.mkdir(dir, {recursive: true});
        await fsp.writeFile(path.join(dir, "x.txt"), "data");

        await clearDir(dir, {keepDir: false});

        assert.equal(fs.existsSync(dir), false);
    });

    it("creates the directory when missing and keepDir=true", async () => {
        const dir = tmpPath("clean-create");
        await clearDir(dir);
        assert.ok(fs.existsSync(dir));
    });

    it("creates missing parents too, and accepts a missing directory when keepDir=false", async () => {
        const dir = path.join(tmpPath("clean-nested"), "deep", "down");
        await clearDir(dir, {keepDir: false});
        assert.equal(fs.existsSync(dir), false);
        await clearDir(dir);
        assert.deepEqual(await fsp.readdir(dir), []);
    });

    it("empties a symlinked directory in place and keeps the link and its mode", async (t) => {
        if (process.platform === "win32") return t.skip("POSIX modes and symlinks");
        const dir = tmpPath("clean-in-place");
        const target = path.join(dir, "target");
        const link = path.join(dir, "link");
        await fsp.mkdir(path.join(target, "nested"), {recursive: true});
        await fsp.writeFile(path.join(target, "a.txt"), "hello");
        await fsp.chmod(target, 0o700);
        await fsp.symlink(target, link);
        await clearDir(link);
        assert.ok((await fsp.lstat(link)).isSymbolicLink());
        assert.deepEqual(await fsp.readdir(target), []);
        assert.equal((await fsp.stat(target)).mode & 0o777, 0o700);
    });

    it("rejects a path that is a file instead of replacing it", async () => {
        const file = tmpPath("clean-file") + ".txt";
        await fsp.mkdir(path.dirname(file), {recursive: true});
        await fsp.writeFile(file, "keep me");
        await assert.rejects(clearDir(file), {code: "ENOTDIR"});
        assert.equal(await fsp.readFile(file, "utf8"), "keep me");
    });
});

describe("delaySync", () => {
    it("blocks for roughly the requested duration", () => {
        const start = Date.now();
        delaySync(60);
        const elapsed = Date.now() - start;
        assert.ok(elapsed >= 55 && elapsed < 400, `elapsed ${elapsed}`);
    });

    it("blocks the event loop while waiting", () => {
        let timerFired = false;
        setTimeout(() => (timerFired = true), 0);
        delaySync(30);
        assert.equal(timerFired, false);
    });

    it("returns immediately for zero, negative and non-numeric input", () => {
        const start = Date.now();
        for (const value of [0, -100, NaN, undefined, null, "abc"]) delaySync(value as never);
        assert.ok(Date.now() - start < 100);
    });
});
