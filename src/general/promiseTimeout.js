import {withTimeout} from "es-toolkit/promise";
import {isPositiveNumber} from "./isPositiveNumber.js";

export async function promiseTimeout(promise, timeoutMs) {
    if (!isPositiveNumber(timeoutMs)) {
        throw new RangeError(`timeoutMs must be a positive number, got ${timeoutMs}`);
    }
    return withTimeout(() => Promise.resolve(promise), timeoutMs);
}
