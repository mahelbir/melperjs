import {computeFnv1a} from "../helpers/general.js";
import {castString} from "./castString.js";

export function fnv1a(value) {
    return computeFnv1a(castString(value)).toString(16).padStart(8, "0");
}
