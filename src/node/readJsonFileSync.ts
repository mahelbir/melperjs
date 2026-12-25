import fs from "fs";
import {parseJsonFileText, resolveJsonReadError} from "../helpers/node.ts";

export function readJsonFileSync<Json = any>(filePath: string, defaultValue: unknown = undefined): Json {
    try {
        return parseJsonFileText(fs.readFileSync(filePath, "utf8")) as Json;
    } catch (error) {
        return resolveJsonReadError(error, defaultValue) as Json;
    }
}
