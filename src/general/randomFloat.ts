import {random} from "es-toolkit/math";
import {resolveRandomRange} from "../helpers/general.ts";

export function randomFloat(min: number, max: number | undefined = undefined): number {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isFinite, "finite numbers");
    return random(lowerBound, upperBound);
}
