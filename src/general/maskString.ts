import {castString} from "./castString.ts";
import {replaceCharactersMiddle} from "../helpers/general.ts";

export function maskString(string: string | null | undefined, startLength = 0, endLength = 0, {maskLength = 3, maskCharacter = "*", keptRatio = 0.5}: {maskLength?: number | null; maskCharacter?: string; keptRatio?: number} = {}): string {
    const characters = Array.from(castString(string));
    if (characters.length === 0) {
        return "";
    }
    const visibleStartLength = startLength > 0 ? Math.floor(startLength) : 0;
    const visibleEndLength = endLength > 0 ? Math.floor(endLength) : 0;
    const visibleRatio = keptRatio > 0 ? Math.min(keptRatio, 1) : 0;
    const keptLength = Math.min(visibleStartLength + visibleEndLength, Math.floor(characters.length * visibleRatio));
    const keptStartLength = keptLength && Math.ceil(keptLength * visibleStartLength / (visibleStartLength + visibleEndLength));
    const mask = maskCharacter.repeat(maskLength ?? characters.length - keptLength);
    return replaceCharactersMiddle(characters, keptStartLength, keptLength - keptStartLength, mask);
}
