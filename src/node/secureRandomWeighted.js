import {isBlank} from "../general/isBlank.js";
import {secureRandomInteger} from "./secureRandomInteger.js";

export function secureRandomWeighted(object) {
    if (isBlank(object)) return undefined;
    const elements = Object.keys(object);
    const weights = Object.values(object);
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    const randomWeight = secureRandomInteger(0, totalWeight);
    let weightSum = 0;
    for (let i = 0; i < elements.length; i++) {
        weightSum += weights[i];
        if (randomWeight < weightSum) {
            return elements[i];
        }
    }
}
