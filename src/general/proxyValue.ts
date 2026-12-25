import {normalizeProxy} from "./normalizeProxy.ts";
import {randomElement} from "./randomElement.ts";
import {randomHex} from "./randomHex.ts";
import {hexFromSeed} from "./hexFromSeed.ts";
import {splitTrim} from "./splitTrim.ts";

export function proxyValue(rawProxy: string | null | undefined, replacements: Record<string, unknown> = {}, {throwOnEmpty = false, throwOnUnfilled = false}: {throwOnEmpty?: boolean; throwOnUnfilled?: boolean} = {}): string | null {
    let proxyUrl = normalizeProxy(randomElement(splitTrim(rawProxy || "")));
    if (!proxyUrl) {
        if (throwOnEmpty) throw new Error("Proxy list is empty");
        return null;
    }

    if (proxyUrl.includes("{")) {
        const {SESSION, ...rest} = replacements;
        let sessionValue: string;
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
