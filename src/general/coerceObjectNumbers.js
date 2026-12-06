import {INTEGER_PATTERN, NUMBER_PATTERN, coerceObjectLeaves} from "../helpers/general.js";

export function coerceObjectNumbers(object) {
    return coerceObjectLeaves(object, (value) => {
        if (typeof value !== "string" || !NUMBER_PATTERN.test(value)) return value;
        const parsedNumber = parseFloat(value);
        const isExact = Number.isFinite(parsedNumber) && (!INTEGER_PATTERN.test(value) || Number.isSafeInteger(parsedNumber));
        return isExact ? parsedNumber : value;
    });
}
