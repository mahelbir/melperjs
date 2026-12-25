import {convertToJsonValue} from "../helpers/general.ts";

export function castString(value: unknown): string {
    if (value == null) return "";
    if (typeof value === "string") return value;
    if (value instanceof Error || value instanceof RegExp) return String(value);
    if (typeof value === "object") {
        try {
            const jsonText = JSON.stringify(value, convertToJsonValue);
            if (jsonText === undefined || jsonText === "null") return "";
            return jsonText.startsWith("\"") ? JSON.parse(jsonText) : jsonText;
        } catch {
            return "{}";
        }
    }
    return String(value);
}
