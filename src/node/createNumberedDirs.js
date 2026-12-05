import fs from "fs";
import path from "path";

export function createNumberedDirs(mainDir, start = 0, end = 9) {
    fs.mkdirSync(mainDir, {recursive: true});
    for (let i = start; i <= end; i++) {
        fs.mkdirSync(path.join(mainDir, `${i}`), {recursive: true});
    }
}
