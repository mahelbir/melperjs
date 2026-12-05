import {castString} from "./castString.js";
import {replaceCharactersMiddle} from "../helpers/general.js";

export function maskString(string, startLength = 0, endLength = 0, {maskLength = 3, maskCharacter = "*", keptRatio = 0.5} = {}) {
    const characters = Array.from(castString(string));
    if (characters.length === 0) {
        return "";
    }
    const keptLength = Math.min(startLength + endLength, Math.floor(characters.length * keptRatio));
    const keptStartLength = keptLength && Math.ceil(keptLength * startLength / (startLength + endLength));
    const mask = maskCharacter.repeat(maskLength ?? characters.length - keptLength);
    return replaceCharactersMiddle(characters, keptStartLength, keptLength - keptStartLength, mask);
}
