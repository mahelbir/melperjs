import {isBlank} from "./isBlank.js";
import {pickWeightedKey} from "../helpers/general.js";

export function randomWeighted(weights) {
    if (isBlank(weights)) return undefined;
    return pickWeightedKey(weights, Math.random);
}
