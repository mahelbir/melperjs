import truncate from "es-toolkit/compat/truncate";
import {castString} from "./castString.js";
import {replaceCharactersMiddle} from "../helpers/general.js";

/**
 * @param {string | null | undefined} string
 * @param {number} [limit=35]
 * @param {object} [options]
 * @param {string} [options.omission="..."]
 * @param {"start" | "middle" | "end"} [options.position="end"]
 * @returns {string}
 */
export function limitString(string, limit = 35, {omission = "...", position = "end"} = {}) {
    const text = castString(string);
    if (position !== "start" && position !== "middle") {
        return truncate(text, {length: limit, omission});
    }
    const characters = Array.from(text);
    if (characters.length <= limit) {
        return text;
    }
    const keptLength = Math.max(0, limit - Array.from(omission).length);
    const keptStartLength = position === "middle" ? Math.ceil(keptLength / 2) : 0;
    return replaceCharactersMiddle(characters, keptStartLength, keptLength - keptStartLength, omission);
}
