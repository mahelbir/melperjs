import {CONSTANTS} from "./CONSTANTS.js";

export function randomHex(length) {
    let hex = "";
    for (let i = 0; i < length; i++) {
        hex += CONSTANTS.HEXADECIMAL[(Math.random() * 16) | 0];
    }
    return hex;
}
