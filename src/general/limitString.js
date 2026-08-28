import truncate from "es-toolkit/compat/truncate";

export function limitString(string, limit = 35, omission = "...") {
    return truncate(string, {length: limit, omission});
}
