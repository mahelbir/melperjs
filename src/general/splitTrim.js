import {castString} from "./castString.js";

export function splitTrim(string, separator = null) {
    return castString(string).split(separator ?? /\r\n|\r|\n/).map(segment => segment.trim()).filter(Boolean);
}
