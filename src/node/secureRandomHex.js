import crypto from "crypto";

import {assertLength} from "../helpers/general.js";

export function secureRandomHex(length) {
    assertLength(length);
    return crypto
        .randomBytes(Math.ceil(length / 2))
        .toString("hex")
        .slice(0, length);
}
