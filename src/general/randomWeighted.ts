import {isBlank} from "./isBlank.ts";
import {pickWeightedKey} from "../helpers/general.ts";

export function randomWeighted<Key extends string>(weights: Readonly<Record<Key, number>> | null | undefined): Key | undefined {
    if (isBlank(weights)) return undefined;
    return pickWeightedKey(weights as Readonly<Record<Key, number>>, Math.random);
}
