export function base64Decode(base64Input, encoding = "utf8") {
    return Buffer.from(base64Input, "base64").toString(encoding);
}
