import {secureRandomInteger} from "./secureRandomInteger.ts";

export function secureRandomBoolean(): boolean {
    return secureRandomInteger(2) === 1;
}
