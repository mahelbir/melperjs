import {CONSTANTS} from "./CONSTANTS.js";
import {assertLength} from "../helpers/general.js";

export function randomHex(length) {
    assertLength(length);
    let hex = "";
    for (let i = 0; i < length; i++) {
        hex += CONSTANTS.HEXADECIMAL[(Math.random() * 16) | 0];
    }
    return hex;
}
