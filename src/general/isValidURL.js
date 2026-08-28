import {hasUrlCanParse} from "../helpers/general.js";

export function isValidURL(url) {
    try {
        if (hasUrlCanParse) return URL.canParse(url);
        new URL(url);
        return true;
    } catch {
        return false;
    }
}
