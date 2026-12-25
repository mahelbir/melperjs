export function cookiesFromHeader(header: string | null | undefined): Record<string, string> {
    const cookies: Record<string, string> = Object.create(null);
    if (!header) return cookies;
    header.split(";").forEach(cookie => {
        const trimmed = cookie.trim();
        if (!trimmed.includes("=")) return;
        const [key, ...valueParts] = trimmed.split("=") as [string, ...string[]];
        const trimmedKey = key.trim();
        if (trimmedKey && !(trimmedKey in cookies)) {
            cookies[trimmedKey] = valueParts.join("=").trim();
        }
    });
    return cookies;
}
