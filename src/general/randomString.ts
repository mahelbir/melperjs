import {CONSTANTS} from "./CONSTANTS.ts";
import {assertLength} from "../helpers/general.ts";

export function randomString(length: number, {numbers = true, uppercase = false}: {numbers?: boolean; uppercase?: boolean} = {}): string {
    assertLength(length);
    let characters = CONSTANTS.LOWER_CASE;
    if (uppercase) characters += CONSTANTS.UPPER_CASE;
    if (numbers) characters += CONSTANTS.NUMBERS;
    let randomText = "";
    for (let i = 0; i < length; i++) {
        randomText += characters[(Math.random() * characters.length) | 0];
    }
    return randomText;
}
