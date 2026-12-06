import {coerceObjectLeaves} from "../helpers/general.js";
import {castString} from "./castString.js";

export function coerceObjectStrings(object) {
    return coerceObjectLeaves(object, castString);
}
