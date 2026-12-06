import {isPlainObject} from "es-toolkit/predicate";

export const FNV_OFFSET_BASIS = 0x811c9dc5;
export const FNV_PRIME = 0x01000193;
export const TEXT_ENCODER = new TextEncoder();
export const hasUrlCanParse = typeof URL.canParse === "function";

export const NUMBER_PATTERN = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i;
export const INTEGER_PATTERN = /^-?\d+$/;
export const MUTATOR_METHODS = {
    Map: ["set", "delete", "clear"],
    Set: ["add", "delete", "clear"],
    WeakMap: ["set", "delete"],
    WeakSet: ["add", "delete"],
    Date: Object.getOwnPropertyNames(Date.prototype).filter(key => key.startsWith("set"))
};

export function computeFnv1a(text) {
    let fnvHash = FNV_OFFSET_BASIS;
    for (const byte of TEXT_ENCODER.encode(text)) {
        fnvHash ^= byte;
        fnvHash = Math.imul(fnvHash, FNV_PRIME);
    }
    return fnvHash >>> 0;
}

export function convertToJsonValue(key, value) {
    if (value instanceof Map) return Object.fromEntries(value);
    if (value instanceof Set) return Array.from(value);
    if (typeof value === "bigint") return value.toString();
    return value;
}

export function coerceObjectLeaves(object, coerceLeaf, visitedObjects = new WeakSet()) {
    if (visitedObjects.has(object)) return object;
    visitedObjects.add(object);
    for (const key of Object.keys(object)) {
        const value = object[key];
        if (Array.isArray(value) || isPlainObject(value)) {
            coerceObjectLeaves(value, coerceLeaf, visitedObjects);
        } else {
            object[key] = coerceLeaf(value);
        }
    }
    return object;
}

export function replaceCharactersMiddle(characters, keptStartLength, keptEndLength, replacement) {
    const keptStart = characters.slice(0, keptStartLength).join("");
    const keptEnd = characters.slice(characters.length - keptEndLength).join("");
    return keptStart + replacement + keptEnd;
}
