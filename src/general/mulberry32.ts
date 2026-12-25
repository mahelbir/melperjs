import {computeFnv1a} from "../helpers/general.ts";

export function mulberry32(seed: number | string): () => number {
    let state = (typeof seed === "string" ? computeFnv1a(seed) : seed) | 0;
    return function () {
        state = (state + 0x6D2B79F5) | 0;
        let t = Math.imul(state ^ (state >>> 15), state | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
