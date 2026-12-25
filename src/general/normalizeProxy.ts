import {randomInteger} from "./randomInteger.ts";
import {splitProxyParts} from "../helpers/general.ts";

export function normalizeProxy(proxy: string | null | undefined, protocol = "http"): string | null {
    proxy = proxy?.trim();
    if (!proxy) return null;

    const schemeMatch = proxy.match(/^([a-z][a-z0-9+.-]*):\/\/(.+)$/i) as [string, string, string] | null;
    if (schemeMatch) {
        protocol = schemeMatch[1];
        proxy = schemeMatch[2];
    }

    let auth = "";
    let body = proxy;

    const atIndex = body.lastIndexOf("@");
    if (atIndex !== -1) {
        auth = body.slice(0, atIndex) + "@";
        body = body.slice(atIndex + 1);
    }

    if (!auth) {
        /* Note: when host is single-token (e.g. "localhost") AND password is all-digit port-shaped,
         the heuristic stays ambiguous; prefer `user:pass@host:port` for those cases. */
        const parts = splitProxyParts(body) as [string, string, string, string] | [string, string, string, string, string];
        const isPort = (segment: string) => /^\d+$/.test(segment) && +segment >= 1 && +segment <= 65535;
        const isHost = (segment: string) => segment.startsWith("[") || segment.includes(".") || /[a-z]/i.test(segment);
        const isIpHost = (segment: string) => /^(\d{1,3}(\.\d{1,3}){3}|\[[\da-f]*:[\da-f:.]+\])$/i.test(segment);
        const isAuthFirst = () => isIpHost(parts[2]) ? !isIpHost(parts[0]) : isHost(parts[2]) && !isHost(parts[0]);
        if (parts.length === 4) {
            if (isPort(parts[3]) && !isPort(parts[1])) {
                // user:pass:host:port
                auth = `${parts[0]}:${parts[1]}@`;
                body = `${parts[2]}:${parts[3]}`;
            } else if (isPort(parts[1]) && !isPort(parts[3])) {
                // host:port:user:pass
                auth = `${parts[2]}:${parts[3]}@`;
                body = `${parts[0]}:${parts[1]}`;
            } else if (isAuthFirst()) {
                // user:pass:host:port (ambiguous; host detected at parts[2])
                auth = `${parts[0]}:${parts[1]}@`;
                body = `${parts[2]}:${parts[3]}`;
            } else {
                // host:port:user:pass (ambiguous fallback)
                auth = `${parts[2]}:${parts[3]}@`;
                body = `${parts[0]}:${parts[1]}`;
            }
        } else if (parts.length === 5) {
            if (isPort(parts[3]) && isPort(parts[4]) && !isPort(parts[1])) {
                // user:pass:host:portStart:portEnd
                auth = `${parts[0]}:${parts[1]}@`;
                body = `${parts[2]}:${parts[3]}:${parts[4]}`;
            } else if (isPort(parts[1]) && isPort(parts[2]) && !isPort(parts[3])) {
                // host:portStart:portEnd:user:pass
                auth = `${parts[3]}:${parts[4]}@`;
                body = `${parts[0]}:${parts[1]}:${parts[2]}`;
            } else if (isAuthFirst()) {
                // user:pass:host:portStart:portEnd (ambiguous; host detected at parts[2])
                auth = `${parts[0]}:${parts[1]}@`;
                body = `${parts[2]}:${parts[3]}:${parts[4]}`;
            } else {
                // host:portStart:portEnd:user:pass (ambiguous fallback)
                auth = `${parts[3]}:${parts[4]}@`;
                body = `${parts[0]}:${parts[1]}:${parts[2]}`;
            }
        }
    }

    const parts = splitProxyParts(body);
    if (parts.length === 3) {
        const start = Number(parts[1]);
        const end = Number(parts[2]);
        if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end) {
            body = `${parts[0]}:${randomInteger(start, end + 1)}`;
        }
    }

    return `${protocol.toLowerCase()}://${auth}${body}`;
}
