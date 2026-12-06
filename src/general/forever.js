import {delay} from "es-toolkit/promise";

import {isPositiveNumber} from "./isPositiveNumber.js";

export async function forever(task, delayMs, {onError = null, onFinally = null} = {}) {
    if (!isPositiveNumber(delayMs))
        throw new Error("delayMs must be a positive number");

    const update = (value) => {
        if (isPositiveNumber(value)) delayMs = value;
    };

    while (true) {
        try {
            update(await task());
        } catch (error) {
            if (onError) update(await onError(error));
        } finally {
            if (onFinally) {
                try {
                    update(await onFinally());
                } catch {
                }
            }
            await delay(delayMs);
        }
    }
}
