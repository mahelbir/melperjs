import {delay} from "es-toolkit/promise";

import {isPositiveNumber} from "./isPositiveNumber.js";

export async function forever(task, delayMs, {onError = null, onFinally = null} = {}) {
    if (!isPositiveNumber(delayMs))
        throw new Error("delayMs must be a positive number");

    const update = (value) => {
        if (isPositiveNumber(value)) delayMs = value;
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
