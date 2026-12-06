import crypto from "crypto";

import {CONSTANTS} from "../general/CONSTANTS.js";
import {assertLength} from "../helpers/general.js";

export function secureRandomString(length, {numbers = true, uppercase = false} = {}) {
    assertLength(length);
    let characters = CONSTANTS.LOWER_CASE;
    if (uppercase) characters += CONSTANTS.UPPER_CASE;
    if (numbers) characters += CONSTANTS.NUMBERS;

    const size = characters.length;
    const limit = 256 - (256 % size);

    let randomText = "";
    while (randomText.length < length) {
        for (const byte of crypto.randomBytes(length - randomText.length)) {
            if (byte < limit) randomText += characters[byte % size];
        }
    }
    return randomText;
}
