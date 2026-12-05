import {digest} from "../helpers/node.js";

export function hash(algorithm, hashInput) {
    return digest(algorithm, hashInput);
}
