import {hash} from "./hash.js";

export function sha256(hashInput) {
    return hash("sha256", hashInput);
}
