export function cookiesToHeader(cookies) {
    if (!cookies) return "";
    return Object.entries(cookies)
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
}
