import {INTEGER_PATTERN, coerceObjectLeaves} from "../helpers/general.js";

export function coerceObjectIntegers(object) {
    return coerceObjectLeaves(object, (value) =>
        typeof value === "string" && INTEGER_PATTERN.test(value) ? parseInt(value, 10) : value
    );
}
