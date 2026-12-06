import fs from "fs";
import {parseJsonFileText, resolveJsonReadError} from "../helpers/node.js";

export function readJsonFileSync(filePath, defaultValue = undefined) {
    try {
        return parseJsonFileText(fs.readFileSync(filePath, "utf8"));
    } catch (error) {
        return resolveJsonReadError(error, defaultValue);
    }
}
