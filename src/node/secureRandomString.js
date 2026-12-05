import crypto from "crypto";

import {CONSTANTS} from "../general/CONSTANTS.js";

export function secureRandomString(length, useNumbers = true, useUppercase = false) {
    let characters = CONSTANTS.LOWER_CASE;
    if (useUppercase) characters += CONSTANTS.UPPER_CASE;
    if (useNumbers) characters += CONSTANTS.NUMBERS;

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
