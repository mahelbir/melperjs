import {random} from "es-toolkit/math";
import {resolveRandomRange} from "../helpers/general.js";

export function randomFloat(min, max = undefined) {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isFinite, "finite numbers");
    return random(lowerBound, upperBound);
}
