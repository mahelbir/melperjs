export function unwrapDefault<Unwrapped = any>(value: unknown): Unwrapped {
    const seen = new WeakSet();
    let current = value;
    while (
        current !== null && typeof current === "object" && !seen.has(current) && "default" in current &&
        (Boolean((current as {__esModule?: unknown}).__esModule) || (current as {[Symbol.toStringTag]?: unknown})[Symbol.toStringTag] === "Module")
        ) {
        seen.add(current);
        current = current.default;
    }
    return current as Unwrapped;
}
