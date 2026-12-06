import {normalizeProxy} from "./normalizeProxy.js";
import {randomHex} from "./randomHex.js";
import {randomInteger} from "./randomInteger.js";
import {hexFromSeed} from "./hexFromSeed.js";
import {splitTrim} from "./splitTrim.js";

export function proxyValue(rawProxy, replacements = {}) {
    const list = splitTrim(rawProxy || "");
    if (list.length === 0) return null;
    const picked = list[randomInteger(0, list.length)];

    let proxyUrl = normalizeProxy(picked);
    if (!proxyUrl) return null;

    if (proxyUrl.includes("{")) {
        const {SESSION, ...rest} = replacements;
        let sessionValue;
        if (!SESSION && SESSION !== 0) {
            sessionValue = randomHex(8);
        } else if (typeof SESSION === "function") {
            sessionValue = SESSION();
        } else {
            sessionValue = hexFromSeed(String(SESSION), 8);
        }
        proxyUrl = proxyUrl.replaceAll("{SESSION}", () => sessionValue);
        for (const [key, value] of Object.entries(rest)) {
            const replacementText = typeof value === "function" ? value() : String(value);
            proxyUrl = proxyUrl.replaceAll(`{${key}}`, () => replacementText);
        }
    }

    return proxyUrl;
}
