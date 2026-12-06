import {isBlank} from "../general/isBlank.js";
import {pickWeightedKey} from "../helpers/general.js";
import {generateSecureRandomFraction} from "../helpers/node.js";

export function secureRandomWeighted(weights) {
    if (isBlank(weights)) return undefined;
    return pickWeightedKey(weights, generateSecureRandomFraction);
}
