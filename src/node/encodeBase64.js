export function encodeBase64(rawInput, {urlSafe = false} = {}) {
    return Buffer.from(rawInput).toString(urlSafe ? "base64url" : "base64");
}
