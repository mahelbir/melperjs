export function stringifyObjectValues(object) {
    for (const key of Object.keys(object)) {
        const value = object[key];
        if (value !== null && typeof value === "object") {
            stringifyObjectValues(value);
        } else {
            object[key] = String(value);
        }
    }
    return object;
}
