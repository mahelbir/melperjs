import {CONSTANTS} from "./CONSTANTS.ts";
import {assertLength} from "../helpers/general.ts";

export function randomHex(length: number): string {
    assertLength(length);
    let hex = "";
    for (let i = 0; i < length; i++) {
        hex += CONSTANTS.HEXADECIMAL[(Math.random() * 16) | 0];
    }
    return hex;
}
