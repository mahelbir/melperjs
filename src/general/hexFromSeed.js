import {mulberry32} from "./mulberry32.js";

export function hexFromSeed(seed, length) {
    const rng = mulberry32(String(seed));
    let hex = "";
    while (hex.length < length) {
        hex += Math.floor(rng() * 0x100000000).toString(16).padStart(8, "0");
    }
    return hex.slice(0, length);
}
