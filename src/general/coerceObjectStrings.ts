import {coerceObjectLeaves} from "../helpers/general.ts";
import {castString} from "./castString.ts";

export function coerceObjectStrings<Coerced = any>(object: object): Coerced {
    return coerceObjectLeaves(object, castString);
}
