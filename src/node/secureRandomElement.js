import {isBlank} from "../general/isBlank.js";
import {secureRandomInteger} from "./secureRandomInteger.js";

export function secureRandomElement(collection) {
    if (isBlank(collection)) return undefined;
    const collectionValues = Array.isArray(collection) ? collection : Object.values(collection);
    if (collectionValues.length === 0) return undefined;
    return collectionValues[secureRandomInteger(0, collectionValues.length)];
}
