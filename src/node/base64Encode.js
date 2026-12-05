export function base64Encode(rawInput) {
    return Buffer.from(rawInput).toString("base64");
}
