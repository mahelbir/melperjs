import {normalizeProxy} from "./normalizeProxy.js";
import {randomElement} from "./randomElement.js";
import {randomHex} from "./randomHex.js";
import {hexFromSeed} from "./hexFromSeed.js";
import {splitTrim} from "./splitTrim.js";

export function proxyValue(rawProxy, replacements = {}, {throwOnEmpty = false, throwOnUnfilled = false} = {}) {
    let proxyUrl = normalizeProxy(randomElement(splitTrim(rawProxy || "")));
    if (!proxyUrl) {
        if (throwOnEmpty) throw new Error("Proxy list is empty");
        return null;
    }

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
        const unfilledPlaceholder = throwOnUnfilled && proxyUrl.match(/\{[^{}]*\}/)?.[0];
        if (unfilledPlaceholder) throw new Error(`Proxy placeholder ${unfilledPlaceholder} is not filled`);
    }

    return proxyUrl;
}
