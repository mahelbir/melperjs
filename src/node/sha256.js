import {hash} from "./hash.js";

export function sha256(hashInput, length = undefined) {
    return hash("sha256", hashInput, length);
}
