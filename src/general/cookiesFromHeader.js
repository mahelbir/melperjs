export function cookiesFromHeader(header) {
    const cookies = Object.create(null);
    if (!header) return cookies;
    header.split(";").forEach(cookie => {
        const trimmed = cookie.trim();
        if (!trimmed.includes("=")) return;
        const [key, ...valueParts] = trimmed.split("=");
        const trimmedKey = key.trim();
        if (trimmedKey && !(trimmedKey in cookies)) {
            cookies[trimmedKey] = valueParts.join("=").trim();
        }
    });
    return cookies;
}
