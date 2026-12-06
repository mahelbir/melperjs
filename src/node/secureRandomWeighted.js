import {isBlank} from "../general/isBlank.js";
import {secureRandomInteger} from "./secureRandomInteger.js";

export function secureRandomWeighted(weights) {
    if (isBlank(weights)) return undefined;
    const weightedKeys = Object.keys(weights);
    const weightValues = Object.values(weights);
    const totalWeight = weightValues.reduce((sum, weight) => sum + weight, 0);
    const randomWeight = secureRandomInteger(0, totalWeight);
    let weightSum = 0;
    for (let i = 0; i < weightedKeys.length; i++) {
        weightSum += weightValues[i];
        if (randomWeight < weightSum) {
            return weightedKeys[i];
        }
    }
}
