import crypto from "crypto";
import {exec, execFile} from "child_process";
import {BlockList} from "net";
import {promisify} from "util";

export const BCRYPT_STRENGTH = 12;
export const COMMAND_MAX_BUFFER = 100_000_000;
export const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]*|[A-Za-z0-9_-]*)={0,2}$/;

export const execAsync = promisify(exec);
export const execFileAsync = promisify(execFile);
export const delayBuffer = new Int32Array(new SharedArrayBuffer(4));

export const privateIpv4Ranges = new BlockList();
for (const [subnetAddress, subnetPrefix] of [
    ["0.0.0.0", 8],
    ["10.0.0.0", 8],
    ["100.64.0.0", 10],
    ["127.0.0.0", 8],
    ["169.254.0.0", 16],
    ["172.16.0.0", 12],
    ["192.0.0.0", 24],
    ["192.168.0.0", 16],
    ["198.18.0.0", 15],
    ["240.0.0.0", 4]
]) {
    privateIpv4Ranges.addSubnet(subnetAddress, subnetPrefix);
}

export function generateSecureRandomFraction() {
    return Number(crypto.randomBytes(8).readBigUInt64BE() >> 11n) / 2 ** 53;
}

export function digest(algorithm, hashInput) {
    return crypto.createHash(algorithm).update(hashInput).digest("hex");
}

export function buildBcryptInput(plainText, key, preHash) {
    if (typeof plainText !== "string" || typeof key !== "string") {
        throw new TypeError("plainText and key must be strings");
    }
    const input = plainText + key;
    return preHash ? digest("sha256", input) : input;
}

export function isValidBase64(base64Input) {
    if (typeof base64Input !== "string") return false;
    const compactInput = base64Input.replace(/[\t\n\f\r ]+/g, "");
    if (!BASE64_PATTERN.test(compactInput)) return false;
    const unpaddedLength = compactInput.replace(/=+$/, "").length;
    return unpaddedLength % 4 !== 1 && (!compactInput.endsWith("=") || compactInput.length % 4 === 0);
}

export function stringifyJsonFileText(jsonValue, space) {
    const fileText = JSON.stringify(jsonValue, null, space);
    if (fileText === undefined) throw new TypeError("jsonValue cannot be serialized to JSON");
    return fileText;
}

export function parseJsonFileText(fileText) {
    return JSON.parse(fileText.charCodeAt(0) === 0xFEFF ? fileText.slice(1) : fileText);
}

export function resolveJsonReadError(error, defaultValue) {
    if (defaultValue === undefined) throw error;
    return defaultValue;
}
