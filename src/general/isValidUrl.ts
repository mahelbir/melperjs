import {hasUrlCanParse} from "../helpers/general.ts";

export function isValidUrl(url: string): boolean {
    try {
        if (hasUrlCanParse) return URL.canParse(url);
        new URL(url);
        return true;
    } catch {
        return false;
    }
}
