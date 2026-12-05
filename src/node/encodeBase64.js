export function encodeBase64(rawInput) {
    return Buffer.from(rawInput).toString("base64");
}
