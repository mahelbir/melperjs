import {randomInt} from "es-toolkit/math";
import {resolveRandomRange} from "../helpers/general.ts";

export function randomInteger(min: number, max: number | undefined = undefined): number {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isSafeInteger, "safe integers");
    return randomInt(lowerBound, upperBound);
}
