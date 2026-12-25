import setCookieParser from "set-cookie-parser";

export function cookiesFromResponse<ResponseLike extends {headers: {getSetCookie(): string[]} | {"set-cookie"?: string | readonly string[]} | Record<string, string | string[] | undefined>}>(response: ResponseLike, {decodeValues = false}: {decodeValues?: boolean} = {}): Record<string, string> {
    const cookieValues: Record<string, string> = Object.create(null);
    const cookies = setCookieParser.parse(response, {decodeValues, silent: true});
    for (const cookie of cookies) {
        cookieValues[cookie.name] = cookie.value;
    }
    return cookieValues;
}
