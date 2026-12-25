import {isValidBase64} from "../helpers/node.ts";

export function decodeBase64(base64Input: string, encoding: "ascii" | "utf8" | "utf-8" | "utf16le" | "ucs2" | "ucs-2" | "base64" | "base64url" | "latin1" | "binary" | "hex" = "utf8", {throwOnError = true}: {throwOnError?: boolean} = {}): string {
    if (throwOnError && !isValidBase64(base64Input)) throw new SyntaxError("Invalid Base64 input");
    return Buffer.from(base64Input, "base64").toString(encoding);
}
