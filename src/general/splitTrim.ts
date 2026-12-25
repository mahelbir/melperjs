import {castString} from "./castString.ts";

export function splitTrim(string: string | null | undefined, separator: string | RegExp | null = null): string[] {
    return castString(string).split(separator ?? /\r\n|\r|\n/).map(segment => segment.trim()).filter(Boolean);
}
