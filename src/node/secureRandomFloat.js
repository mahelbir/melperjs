import {resolveRandomRange} from "../helpers/general.js";
import {generateSecureRandomFraction} from "../helpers/node.js";

export function secureRandomFloat(min, max = undefined) {
    const [lowerBound, upperBound] = resolveRandomRange(min, max, Number.isFinite, "finite numbers");
    return lowerBound + generateSecureRandomFraction() * (upperBound - lowerBound);
}
