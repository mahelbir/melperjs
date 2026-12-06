import {promises as fsp} from "fs";
import path from "path";
import {range} from "es-toolkit/math";

export async function createNumberedDirs(parentDir, start = 0, end = 9) {
    await fsp.mkdir(parentDir, {recursive: true});
    await Promise.all(range(start, end + 1).map((dirNumber) => fsp.mkdir(path.join(parentDir, `${dirNumber}`), {recursive: true})));
}
