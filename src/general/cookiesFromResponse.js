import setCookieParser from "set-cookie-parser";

export function cookiesFromResponse(response, {decodeValues = false} = {}) {
    const cookieValues = {};
    const cookies = setCookieParser.parse(response, {decodeValues, silent: true});
    for (const cookie of cookies) {
        cookieValues[cookie.name] = cookie.value;
    }
    return cookieValues;
}
