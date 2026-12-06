import {promises as fsp} from "fs";

import {stringifyJsonFileText} from "../helpers/node.js";

// Not atomic
export async function writeJsonFile(filePath, jsonValue, {space} = {}) {
    await fsp.writeFile(filePath, stringifyJsonFileText(jsonValue, space), "utf8");
}
