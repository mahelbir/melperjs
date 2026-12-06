import {promises as fsp} from "fs";
import {parseJsonFileText, resolveJsonReadError} from "../helpers/node.js";

export async function readJsonFile(filePath, defaultValue = undefined) {
    try {
        return parseJsonFileText(await fsp.readFile(filePath, "utf8"));
    } catch (error) {
        return resolveJsonReadError(error, defaultValue);
    }
}
