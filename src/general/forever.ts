import {delay} from "es-toolkit/promise";

import {isPositiveNumber} from "./isPositiveNumber.ts";

export async function forever(task: () => unknown, delayMs: number, {onError = null, onFinally = null}: {onError?: ((error: unknown) => unknown) | null; onFinally?: (() => unknown) | null} = {}): Promise<never> {
    if (!isPositiveNumber(delayMs))
        throw new Error("delayMs must be a positive number");

    const update = (value: unknown) => {
        if (isPositiveNumber(value)) delayMs = value as number;
    };
    const runOnFinally = async () => {
        if (!onFinally) return;
        try {
            update(await onFinally());
        } catch {
        }
    };

    while (true) {
        try {
            update(await task());
        } catch (error) {
            if (onError) {
                try {
                    update(await onError(error));
                } catch (onErrorFailure) {
                    await runOnFinally();
                    throw onErrorFailure;
                }
            }
        }
        await runOnFinally();
        await delay(delayMs);
    }
}
