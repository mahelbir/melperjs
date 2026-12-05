import fs from "fs";

export function readJsonFileSync(filePath, defaultValue = {}) {
    try {
        const fileText = fs.readFileSync(filePath, "utf8");
        return JSON.parse(fileText);
    } catch {
        return defaultValue;
    }
}
