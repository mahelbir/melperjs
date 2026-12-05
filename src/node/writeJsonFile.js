import {promises as fsp} from "fs";

export function writeJsonFile(filePath, fileContent) {
    const fileText = JSON.stringify(fileContent);
    return fsp.writeFile(filePath, fileText, "utf8");
}
