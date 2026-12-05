import {promises as fsp} from "fs";

export async function readJsonFile(filePath, defaultValue = {}) {
    try {
        const fileText = await fsp.readFile(filePath, "utf8");
        return JSON.parse(fileText);
    } catch {
        return defaultValue;
    }
}
