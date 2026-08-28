import {AbortError} from "es-toolkit/error";
import {delay} from "es-toolkit/promise";

export async function retry(task, maxAttempts = 1, onError = null, {delayMs = 0, backoffFactor = 1, signal = null} = {}) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (signal?.aborted) throw new AbortError();
        try {
            return await task();
        } catch (error) {
            if (onError) await onError(error, attempt);
            if (attempt >= maxAttempts) throw error;
            if (delayMs > 0) await delay(delayMs * backoffFactor ** (attempt - 1), {signal});
        }
    }
}
