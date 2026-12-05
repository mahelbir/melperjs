import {normalizeProxy} from "./normalizeProxy.js";

export function parseProxy(proxy, protocol = "http") {
    const normalized = normalizeProxy(proxy, protocol);
    if (!normalized) return null;

    const [scheme, rest] = normalized.split("://");
    const atIndex = rest.lastIndexOf("@");
    const authPart = atIndex === -1 ? null : rest.slice(0, atIndex);
    const hostPart = atIndex === -1 ? rest : rest.slice(atIndex + 1);

    const [host, port] = hostPart.split(":");
    const parsedProxy = {
        protocol: scheme,
        host,
        port: parseInt(port, 10),
    };

    if (authPart !== null) {
        const colonIndex = authPart.indexOf(":");
        const [username, password] = colonIndex === -1
            ? [authPart, ""]
            : [authPart.slice(0, colonIndex), authPart.slice(colonIndex + 1)];
        parsedProxy.auth = {username, password};
    }

    return parsedProxy;
}
