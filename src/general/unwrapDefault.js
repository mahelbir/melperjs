export function unwrapDefault(value) {
    const seen = new WeakSet();
    let current = value;
    while (
        current !== null && typeof current === "object" && !seen.has(current) && "default" in current &&
        (Boolean(current.__esModule) || current[Symbol.toStringTag] === "Module")
        ) {
        seen.add(current);
        current = current.default;
    }
    return current;
}
