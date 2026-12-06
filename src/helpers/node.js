import crypto from "crypto";
import {exec, execFile} from "child_process";
import {BlockList} from "net";
import {promisify} from "util";

export const BCRYPT_STRENGTH = 12;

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
    ["192.168.0.0", 16]
]) {
    privateIpv4Ranges.addSubnet(subnetAddress, subnetPrefix);
}

export function digest(algorithm, hashInput) {
    return crypto.createHash(algorithm).update(hashInput).digest("hex");
}

export function bcryptInput(plainText, key, preHash) {
    const input = plainText + key;
    return preHash ? digest("sha256", input) : input;
}

export function parseJsonFileText(fileText) {
    return JSON.parse(fileText.replace(/^﻿/, ""));
}

export function resolveJsonReadError(error, defaultValue) {
    if (defaultValue === undefined) throw error;
    return defaultValue;
}
