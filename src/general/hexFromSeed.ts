import {mulberry32} from "./mulberry32.ts";
import {castString} from "./castString.ts";
import {assertLength} from "../helpers/general.ts";

export function hexFromSeed(seed: unknown, length: number): string {
    assertLength(length);
    const rng = mulberry32(castString(seed));
    let hex = "";
    while (hex.length < length) {
        hex += Math.floor(rng() * 0x100000000).toString(16).padStart(8, "0");
    }
    return hex.slice(0, length);
}
