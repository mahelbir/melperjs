import crypto from "crypto";

import {assertLength} from "../helpers/general.ts";

export function secureRandomHex(length: number): string {
    assertLength(length);
    return crypto
        .randomBytes(Math.ceil(length / 2))
        .toString("hex")
        .slice(0, length);
}
