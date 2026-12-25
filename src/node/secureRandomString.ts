import crypto from "crypto";

import {CONSTANTS} from "../general/CONSTANTS.ts";
import {assertLength} from "../helpers/general.ts";

export function secureRandomString(length: number, {numbers = true, uppercase = false}: {numbers?: boolean; uppercase?: boolean} = {}): string {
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
