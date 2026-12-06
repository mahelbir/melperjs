import {delay} from "es-toolkit/promise";

export async function retry(task, {maxAttempts = 1, onError = null, delayMs = 0, backoffFactor = 1, signal = null} = {}) {
    if (!(Number.isInteger(maxAttempts) && maxAttempts > 0) && maxAttempts !== Infinity) {
        throw new RangeError(`maxAttempts must be a positive integer or Infinity, got ${maxAttempts}`);
    }
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        signal?.throwIfAborted();
        try {
            return await task();
        } catch (error) {
            if (onError) await onError(error, attempt);
            if (attempt >= maxAttempts) throw error;
            if (delayMs > 0) {
                await delay(delayMs * backoffFactor ** (attempt - 1), {signal}).catch((delayError) => {
                    signal?.throwIfAborted();
                    throw delayError;
                });
            }
        }
    }
}
