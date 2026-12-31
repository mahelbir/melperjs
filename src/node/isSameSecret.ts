import {timingSafeEqual} from "node:crypto";
import {isUint8Array} from "node:util/types";

import {digestBytes} from "../helpers/node.ts";

export function isSameSecret(presented: unknown, expected: string | Uint8Array): boolean {
    if (typeof presented !== "string" && !isUint8Array(presented)) return false;
    if (typeof expected !== "string" && !isUint8Array(expected)) return false;
    return timingSafeEqual(digestBytes("sha256", presented), digestBytes("sha256", expected));
}
