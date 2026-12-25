import isEmpty from "es-toolkit/compat/isEmpty";

export function isBlank(value: unknown): boolean {
    if (typeof value === "number") return value === 0;
    if (typeof value === "bigint") return value === 0n;
    if (typeof value === "function" || typeof value === "symbol") return false;
    if (value instanceof Date || value instanceof Error) return false;
    return isEmpty(value);
}
