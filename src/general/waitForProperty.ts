import {isPositiveNumber} from "./isPositiveNumber.ts";

export function waitForProperty<PropertyValue = any>(object: object, property: string, timeoutMs: number, intervalMs = 100): Promise<PropertyValue> {
    if (!isPositiveNumber(timeoutMs)) {
        return Promise.reject(new RangeError(`timeoutMs must be a positive number, got ${timeoutMs}`));
    }
    return new Promise((resolve, reject) => {
        if (Object.hasOwn(object, property)) {
            resolve((object as Record<string, unknown>)[property] as PropertyValue);
            return;
        }
        const startTime = Date.now();
        const checkProperty = setInterval(() => {
            if (Object.hasOwn(object, property)) {
                clearInterval(checkProperty);
                resolve((object as Record<string, unknown>)[property] as PropertyValue);
            } else if (Date.now() - startTime >= timeoutMs) {
                clearInterval(checkProperty);
                reject(new Error(`Property "${property}" did not appear within ${timeoutMs}ms`));
            }
        }, intervalMs);
    });
}
