import {CONSTANTS} from "./CONSTANTS.ts";

export function isInt32(value: unknown): boolean {
    return Number.isInteger(value) && (value as number) >= CONSTANTS.INT32_MIN && (value as number) <= CONSTANTS.INT32_MAX;
}
