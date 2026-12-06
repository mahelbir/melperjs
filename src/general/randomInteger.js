import {randomInt} from "es-toolkit/math";
import {resolveRandomRange} from "../helpers/general.js";

export function randomInteger(min, max = undefined) {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isSafeInteger, "safe integers");
    return randomInt(lowerBound, upperBound);
}
