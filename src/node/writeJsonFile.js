import {promises as fsp} from "fs";

// Not atomic
export function writeJsonFile(filePath, fileContent, {space} = {}) {
    const fileText = JSON.stringify(fileContent, null, space);
    return fsp.writeFile(filePath, fileText, "utf8");
}
