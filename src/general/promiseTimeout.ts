import {withTimeout} from "es-toolkit/promise";
import {isPositiveNumber} from "./isPositiveNumber.ts";

export async function promiseTimeout<Settled>(promise: Settled | PromiseLike<Settled>, timeoutMs: number): Promise<Awaited<Settled>> {
    if (!isPositiveNumber(timeoutMs)) {
        throw new RangeError(`timeoutMs must be a positive number, got ${timeoutMs}`);
    }
    return withTimeout(() => Promise.resolve(promise), timeoutMs);
}
