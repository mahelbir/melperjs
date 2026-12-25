import {resolveRandomRange} from "../helpers/general.ts";
import {generateSecureRandomFraction} from "../helpers/node.ts";

export function secureRandomFloat(min: number, max: number | undefined = undefined): number {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isFinite, "finite numbers");
    return lowerBound + generateSecureRandomFraction() * (upperBound - lowerBound);
}
