import {isBlank} from "./isBlank.js";

export function randomElement(collection) {
    if (isBlank(collection)) return undefined;
    const collectionValues = Array.isArray(collection) ? collection : Object.values(collection);
    if (collectionValues.length === 0) return undefined;
    return collectionValues[Math.floor(Math.random() * collectionValues.length)];
}
