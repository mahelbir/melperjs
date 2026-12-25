import {digest} from "../helpers/node.ts";

// For versioning, a length of 10 is recommended.
export function hash(algorithm: string, hashInput: string | Uint8Array, length: number | null | undefined = undefined): string {
    const hexDigest = digest(algorithm, hashInput);
    if (length == null) return hexDigest;
    if (!Number.isSafeInteger(length) || length <= 0) {
        throw new RangeError(`length must be a positive integer, got ${length}`);
    }
    return hexDigest.slice(0, length);
}
