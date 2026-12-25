import fs from "fs";

import {stringifyJsonFileText} from "../helpers/node.ts";

// Not atomic
export function writeJsonFileSync(filePath: string, jsonValue: unknown, {space}: {space?: number | string | undefined} = {}): void {
    fs.writeFileSync(filePath, stringifyJsonFileText(jsonValue, space), "utf8");
}
