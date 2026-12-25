import {shuffle} from "es-toolkit/array";
import {castString} from "./castString.ts";

export function shuffleString(string: string | null | undefined): string {
    return shuffle(Array.from(castString(string))).join("");
}
