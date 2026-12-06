import fs from "fs";

import {stringifyJsonFileText} from "../helpers/node.js";

// Not atomic
export function writeJsonFileSync(filePath, jsonValue, {space} = {}) {
    fs.writeFileSync(filePath, stringifyJsonFileText(jsonValue, space), "utf8");
}
