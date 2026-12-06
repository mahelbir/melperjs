import {hash} from "./hash.js";

export function md5(hashInput, length = undefined) {
    return hash("md5", hashInput, length);
}
