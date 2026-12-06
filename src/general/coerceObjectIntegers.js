import {INTEGER_PATTERN, coerceObjectLeaves} from "../helpers/general.js";

export function coerceObjectIntegers(object) {
    return coerceObjectLeaves(object, (value) => {
        if (typeof value !== "string" || !INTEGER_PATTERN.test(value)) return value;
        const parsedInteger = parseInt(value, 10);
        return Number.isSafeInteger(parsedInteger) ? parsedInteger : value;
    });
}
