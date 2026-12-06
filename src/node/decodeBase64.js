import {isValidBase64} from "../helpers/node.js";

export function decodeBase64(base64Input, encoding = "utf8", {throwOnError = true} = {}) {
    if (throwOnError && !isValidBase64(base64Input)) throw new SyntaxError("Invalid Base64 input");
    return Buffer.from(base64Input, "base64").toString(encoding);
}
