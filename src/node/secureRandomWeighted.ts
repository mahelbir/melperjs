import {isBlank} from "../general/isBlank.ts";
import {pickWeightedKey} from "../helpers/general.ts";
import {generateSecureRandomFraction} from "../helpers/node.ts";

export function secureRandomWeighted<Key extends string>(weights: Readonly<Record<Key, number>> | null | undefined): Key | undefined {
    if (isBlank(weights)) return undefined;
    return pickWeightedKey(weights as Readonly<Record<Key, number>>, generateSecureRandomFraction);
}
