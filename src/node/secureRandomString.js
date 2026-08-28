import crypto from "crypto";

import {CONSTANTS} from "../general/CONSTANTS.js";

export function secureRandomString(length, useNumbers = true, useUppercase = false) {
    let characters = CONSTANTS.LOWER_CASE;
    if (useUppercase) characters += CONSTANTS.UPPER_CASE;
    if (useNumbers) characters += CONSTANTS.NUMBERS;

    const size = characters.length;
    const limit = 256 - (256 % size);

    let result = '';
    while (result.length < length) {
        for (const byte of crypto.randomBytes(length - result.length)) {
            if (byte < limit) result += characters[byte % size];
        }
    }
    return result;
}
