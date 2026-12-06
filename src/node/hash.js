import {digest} from "../helpers/node.js";

// For versioning, a length of 10 is recommended.
export function hash(algorithm, hashInput, length = undefined) {
    const hexDigest = digest(algorithm, hashInput);
    if (length == null) return hexDigest;
    if (!Number.isSafeInteger(length) || length <= 0) {
        throw new RangeError(`length must be a positive integer, got ${length}`);
    }
    return hexDigest.slice(0, length);
}
