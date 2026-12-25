export function cookiesToHeader(cookies: Readonly<Record<string, string | number | boolean | null | undefined>> | null | undefined): string {
    if (!cookies) return "";
    return Object.entries(cookies)
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
}
