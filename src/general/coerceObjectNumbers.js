import {NUMBER_PATTERN, coerceObjectLeaves} from "../helpers/general.js";

export function coerceObjectNumbers(object) {
    return coerceObjectLeaves(object, (value) =>
        typeof value === "string" && NUMBER_PATTERN.test(value) ? parseFloat(value) : value
    );
}
