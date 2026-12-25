import {computeFnv1a} from "../helpers/general.ts";
import {castString} from "./castString.ts";

export function fnv1a(value: unknown): string {
    return computeFnv1a(castString(value)).toString(16).padStart(8, "0");
}
