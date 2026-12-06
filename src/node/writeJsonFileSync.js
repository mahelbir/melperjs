import fs from "fs";

// Not atomic
export function writeJsonFileSync(filePath, jsonValue, {space} = {}) {
    const fileText = JSON.stringify(jsonValue, null, space);
    return fs.writeFileSync(filePath, fileText, "utf8");
}
