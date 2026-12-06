import {CONSTANTS} from "./CONSTANTS.js";
import {assertLength} from "../helpers/general.js";

export function randomString(length, {numbers = true, uppercase = false} = {}) {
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
