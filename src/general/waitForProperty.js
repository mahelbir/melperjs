import {isPositiveNumber} from "./isPositiveNumber.js";

export function waitForProperty(object, property, timeoutMs, intervalMs = 100) {
    if (!isPositiveNumber(timeoutMs)) {
        return Promise.reject(new RangeError(`timeoutMs must be a positive number, got ${timeoutMs}`));
    }
    return new Promise((resolve, reject) => {
        if (Object.hasOwn(object, property)) {
            resolve(object[property]);
            return;
        }
        const startTime = Date.now();
        const checkProperty = setInterval(() => {
            if (Object.hasOwn(object, property)) {
                clearInterval(checkProperty);
                resolve(object[property]);
            } else if (Date.now() - startTime >= timeoutMs) {
                clearInterval(checkProperty);
                reject(new Error(`Property "${property}" did not appear within ${timeoutMs}ms`));
            }
        }, intervalMs);
    });
}
