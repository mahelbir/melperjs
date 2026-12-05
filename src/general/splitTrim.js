export function splitTrim(string, separator = null) {
    return string.split(separator ?? /\r?\n/).map(segment => segment.trim()).filter(Boolean);
}
