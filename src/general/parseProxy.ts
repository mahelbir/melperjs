import {normalizeProxy} from "./normalizeProxy.ts";
import {splitProxyParts} from "../helpers/general.ts";

export interface ParsedProxy {
    protocol: string;
    host: string;
    port?: number;
    auth?: {username: string; password: string};
}

export function parseProxy(proxy: string | null | undefined, protocol = "http"): ParsedProxy | null {
    const normalized = normalizeProxy(proxy, protocol);
    if (!normalized) return null;

    const [scheme, rest] = normalized.split("://") as [string, string];
    const atIndex = rest.lastIndexOf("@");
    const authPart = atIndex === -1 ? null : rest.slice(0, atIndex);
    const hostPart = atIndex === -1 ? rest : rest.slice(atIndex + 1);

    const [host, port] = splitProxyParts(hostPart) as [string, string];
    const parsedProxy: ParsedProxy = {
        protocol: scheme,
        host: host.startsWith("[") ? host.slice(1, -1) : host,
    };
    const portNumber = parseInt(port, 10);
    if (Number.isInteger(portNumber)) parsedProxy.port = portNumber;

    if (authPart !== null) {
        const colonIndex = authPart.indexOf(":");
        const [username, password] = colonIndex === -1
            ? [authPart, ""]
            : [authPart.slice(0, colonIndex), authPart.slice(colonIndex + 1)];
        parsedProxy.auth = {username, password};
    }

    return parsedProxy;
}
