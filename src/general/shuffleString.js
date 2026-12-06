import {shuffle} from "es-toolkit/array";
import {castString} from "./castString.js";

export function shuffleString(string) {
    return shuffle(Array.from(castString(string))).join("");
}
