import {promises as fsp} from "fs";

// Not atomic
export function writeJsonFile(filePath, jsonValue, {space} = {}) {
    const fileText = JSON.stringify(jsonValue, null, space);
    return fsp.writeFile(filePath, fileText, "utf8");
}
