import {INTEGER_PATTERN, coerceObjectLeaves} from "../helpers/general.ts";

export function coerceObjectIntegers<Coerced = any>(object: object): Coerced {
    return coerceObjectLeaves(object, (value) => {
        if (typeof value !== "string" || !INTEGER_PATTERN.test(value)) return value;
        const parsedInteger = parseInt(value, 10);
        return Number.isSafeInteger(parsedInteger) ? parsedInteger : value;
    });
}
