import fs from "fs";

export function writeJsonFileSync(filePath, fileContent) {
    const fileText = JSON.stringify(fileContent);
    return fs.writeFileSync(filePath, fileText, "utf8");
}
