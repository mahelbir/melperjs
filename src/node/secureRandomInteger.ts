import crypto from "crypto";

export function secureRandomInteger(min: number, max: number | undefined = undefined): number {
    return crypto.randomInt(min, max as number);
}
