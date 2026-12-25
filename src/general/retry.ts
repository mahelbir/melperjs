import {delay} from "es-toolkit/promise";

type RetryOptions = {
    maxAttempts?: number;
    onError?: ((error: unknown, attempt: number) => unknown) | null;
    delayMs?: number;
    backoffFactor?: number;
    signal?: AbortSignal | null;
};

export function retry<Settled>(task: () => Settled | PromiseLike<Settled>, options?: RetryOptions): Promise<Awaited<Settled>>;
export async function retry<Settled>(task: () => Settled | PromiseLike<Settled>, {maxAttempts = 1, onError = null, delayMs = 0, backoffFactor = 1, signal = null}: RetryOptions = {}): Promise<Awaited<Settled> | undefined> {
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
                await delay(delayMs * backoffFactor ** (attempt - 1), {signal} as {signal: AbortSignal}).catch((delayError) => {
                    signal?.throwIfAborted();
                    throw delayError;
                });
            }
        }
    }
}
