import {isLength, isPlainObject} from "es-toolkit/predicate";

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

export function assertLength(length) {
    if (!isLength(length)) {
        throw new RangeError(`length must be a non-negative safe integer, got ${length}`);
    }
}

export function resolveRandomRange(min, max, isValidBound, boundDescription) {
    const [lowerBound, upperBound] = max === undefined ? [0, min] : [min, max];
    if (!isValidBound(lowerBound) || !isValidBound(upperBound)) {
        throw new TypeError(`min and max must be ${boundDescription}, got ${lowerBound} and ${upperBound}`);
    }
    if (upperBound <= lowerBound) {
        throw new RangeError(`max must be greater than min, got ${lowerBound} and ${upperBound}`);
    }
    return [lowerBound, upperBound];
}

export function pickWeightedKey(weights, generateRandomFraction) {
    const weightedKeys = Object.keys(weights);
    const cumulativeWeights = [];
    let totalWeight = 0;
    for (const weightedKey of weightedKeys) {
        totalWeight += weights[weightedKey];
        cumulativeWeights.push(totalWeight);
    }
    if (!(totalWeight > 0 && Number.isFinite(totalWeight))) {
        throw new RangeError(`Total of weights must be a positive finite number, got ${totalWeight}`);
    }
    const randomWeight = generateRandomFraction() * totalWeight;
    const lastIndex = weightedKeys.length - 1;
    for (let i = 0; i < lastIndex; i++) {
        if (randomWeight < cumulativeWeights[i]) return weightedKeys[i];
    }
    return weightedKeys[lastIndex];
}

export function splitProxyParts(proxyText) {
    if (!proxyText.includes("[")) return proxyText.split(":");
    const isOpenBracketPart = (proxyPart) => proxyPart?.startsWith("[") && !proxyPart.includes("]");
    const proxyParts = [];
    for (const proxyPart of proxyText.split(":")) {
        if (isOpenBracketPart(proxyParts.at(-1))) proxyParts[proxyParts.length - 1] += `:${proxyPart}`;
        else proxyParts.push(proxyPart);
    }
    return isOpenBracketPart(proxyParts.at(-1)) ? proxyText.split(":") : proxyParts;
}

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
    if (object === null || typeof object !== "object") {
        throw new TypeError(`Expected an object or array, got ${object === null ? "null" : typeof object}`);
    }
    if (visitedObjects.has(object)) return object;
    visitedObjects.add(object);
    for (const key of Object.keys(object)) {
        const value = object[key];
        if (Array.isArray(value) || isPlainObject(value)) {
            coerceObjectLeaves(value, coerceLeaf, visitedObjects);
        } else {
            const coercedValue = coerceLeaf(value);
            if (!Object.is(coercedValue, value)) object[key] = coercedValue;
        }
    }
    return object;
}

export function replaceCharactersMiddle(characters, keptStartLength, keptEndLength, replacement) {
    const keptStart = characters.slice(0, keptStartLength).join("");
    const keptEnd = characters.slice(characters.length - keptEndLength).join("");
    return keptStart + replacement + keptEnd;
}
