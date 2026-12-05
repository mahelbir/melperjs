import {hash} from "./hash.js";

export function md5(hashInput) {
    return hash("md5", hashInput);
}
