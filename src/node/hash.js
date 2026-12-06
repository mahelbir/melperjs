import {digest} from "../helpers/node.js";

// For versioning, a length of 10 is recommended.
export function hash(algorithm, hashInput, length = undefined) {
    return digest(algorithm, hashInput).slice(0, length);
}
