import {isLength, isPlainObject} from "es-toolkit/predicate";

export const FNV_OFFSET_BASIS = 0x811c9dc5;
export const FNV_PRIME = 0x01000193;
export const TEXT_ENCODER: InstanceType<typeof TextEncoder> = new TextEncoder();
export const hasUrlCanParse: boolean = typeof URL.canParse === "function";

export const NUMBER_PATTERN: RegExp = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i;
export const INTEGER_PATTERN: RegExp = /^-?\d+$/;
export const MUTATOR_METHODS: Readonly<Record<string, readonly string[]>> = {
    Map: ["set", "delete", "clear"],
    Set: ["add", "delete", "clear"],
    WeakMap: ["set", "delete"],
    WeakSet: ["add", "delete"],
    Date: Object.getOwnPropertyNames(Date.prototype).filter(key => key.startsWith("set"))
};

export function assertLength(length: number): void {
    if (!isLength(length)) {
        throw new RangeError(`length must be a non-negative safe integer, got ${length}`);
    }
}

export function resolveRandomRange(min: number, max: number | undefined, isValidBound: (bound: unknown) => boolean, boundDescription: string): [number, number] {
    const [lowerBound, upperBound] = max === undefined ? [0, min] : [min, max];
    if (!isValidBound(lowerBound) || !isValidBound(upperBound)) {
        throw new TypeError(`min and max must be ${boundDescription}, got ${lowerBound} and ${upperBound}`);
    }
    if (upperBound <= lowerBound) {
        throw new RangeError(`max must be greater than min, got ${lowerBound} and ${upperBound}`);
    }
    return [lowerBound, upperBound];
}

export function pickWeightedKey<Key extends string>(weights: Readonly<Record<Key, number>>, generateRandomFraction: () => number): Key {
    const weightedKeys = Object.keys(weights) as Key[];
    const cumulativeWeights: number[] = [];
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
        if (randomWeight < (cumulativeWeights[i] as number)) return weightedKeys[i] as Key;
    }
    return weightedKeys[lastIndex] as Key;
}

export function splitProxyParts(proxyText: string): string[] {
    if (!proxyText.includes("[")) return proxyText.split(":");
    const isOpenBracketPart = (proxyPart: string | undefined) => proxyPart?.startsWith("[") && !proxyPart.includes("]");
    const proxyParts: string[] = [];
    for (const proxyPart of proxyText.split(":")) {
        if (isOpenBracketPart(proxyParts.at(-1))) proxyParts[proxyParts.length - 1] += `:${proxyPart}`;
        else proxyParts.push(proxyPart);
    }
    return isOpenBracketPart(proxyParts.at(-1)) ? proxyText.split(":") : proxyParts;
}

export function computeFnv1a(text: string): number {
    let fnvHash = FNV_OFFSET_BASIS;
    for (const byte of TEXT_ENCODER.encode(text)) {
        fnvHash ^= byte;
        fnvHash = Math.imul(fnvHash, FNV_PRIME);
    }
    return fnvHash >>> 0;
}

export function convertToJsonValue(_key: string, value: unknown): unknown {
    if (value instanceof Map) return Object.fromEntries(value);
    if (value instanceof Set) return Array.from(value);
    if (typeof value === "bigint") return value.toString();
    return value;
}

export function coerceObjectLeaves<Coerced = any>(object: object, coerceLeaf: (value: unknown) => unknown, visitedObjects: WeakSet<object> = new WeakSet()): Coerced {
    if (object === null || typeof object !== "object") {
        throw new TypeError(`Expected an object or array, got ${object === null ? "null" : typeof object}`);
    }
    if (visitedObjects.has(object)) return object as Coerced;
    visitedObjects.add(object);
    for (const key of Object.keys(object)) {
        const value = (object as Record<string, unknown>)[key];
        if (Array.isArray(value) || isPlainObject(value)) {
            coerceObjectLeaves(value, coerceLeaf, visitedObjects);
        } else {
            const coercedValue = coerceLeaf(value);
            if (!Object.is(coercedValue, value)) (object as Record<string, unknown>)[key] = coercedValue;
        }
    }
    return object as Coerced;
}

export function replaceCharactersMiddle(characters: readonly string[], keptStartLength: number, keptEndLength: number, replacement: string): string {
    const keptStart = characters.slice(0, keptStartLength).join("");
    const keptEnd = characters.slice(characters.length - keptEndLength).join("");
    return keptStart + replacement + keptEnd;
}
