export function encodeBase64(rawInput: string | Uint8Array, {urlSafe = false}: {urlSafe?: boolean} = {}): string {
    return Buffer.from(rawInput).toString(urlSafe ? "base64url" : "base64");
}
