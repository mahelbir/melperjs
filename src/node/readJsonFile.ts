import {promises as fsp} from "fs";
import {parseJsonFileText, resolveJsonReadError} from "../helpers/node.ts";

export async function readJsonFile<Json = any>(filePath: string, defaultValue: unknown = undefined): Promise<Json> {
    try {
        return parseJsonFileText(await fsp.readFile(filePath, "utf8")) as Json;
    } catch (error) {
        return resolveJsonReadError(error, defaultValue) as Json;
    }
}
