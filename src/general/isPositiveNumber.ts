export function isPositiveNumber(value: unknown): boolean {
    return Number.isFinite(value) && (value as number) > 0;
}
