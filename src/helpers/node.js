import crypto from "crypto";
import {exec, execFile} from "child_process";
import {promisify} from "util";

export const BCRYPT_STRENGTH = 12;

export const execAsync = promisify(exec);
export const execFileAsync = promisify(execFile);
export const delayBuffer = new Int32Array(new SharedArrayBuffer(4));

export function digest(algorithm, hashInput) {
    return crypto.createHash(algorithm).update(hashInput).digest("hex");
}

export function bcryptInput(plainText, key, preHash) {
    const input = plainText + key;
    return preHash ? digest("sha256", input) : input;
}
