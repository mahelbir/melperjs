import {promises as fsp} from "fs";

import {stringifyJsonFileText} from "../helpers/node.ts";

// Not atomic
export async function writeJsonFile(filePath: string, jsonValue: unknown, {space}: {space?: number | string | undefined} = {}): Promise<void> {
    await fsp.writeFile(filePath, stringifyJsonFileText(jsonValue, space), "utf8");
}
