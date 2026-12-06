import {isBlank} from "./isBlank.js";

export function randomWeighted(weights) {
    if (isBlank(weights)) return undefined;
    const weightedKeys = Object.keys(weights);
    const weightValues = Object.values(weights);
    const totalWeight = weightValues.reduce((sum, weight) => sum + weight, 0);
    const randomWeight = Math.random() * totalWeight;
    let weightSum = 0;
    for (let i = 0; i < weightedKeys.length; i++) {
        weightSum += weightValues[i];
        if (randomWeight < weightSum) {
            return weightedKeys[i];
        }
    }
}
