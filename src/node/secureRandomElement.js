import {isBlank} from "../general/isBlank.js";
import {secureRandomInteger} from "./secureRandomInteger.js";

export function secureRandomElement(object) {
    if (isBlank(object)) return undefined;
    const values = Array.isArray(object) ? object : Object.values(object);
    if (values.length === 0) return undefined;
    return values[secureRandomInteger(0, values.length)];
}
