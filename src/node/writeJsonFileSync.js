import fs from "fs";

// Not atomic
export function writeJsonFileSync(filePath, fileContent, {space} = {}) {
    const fileText = JSON.stringify(fileContent, null, space);
    return fs.writeFileSync(filePath, fileText, "utf8");
}
