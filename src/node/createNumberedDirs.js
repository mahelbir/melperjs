import {promises as fsp} from "fs";
import path from "path";
import {range} from "es-toolkit/math";

export async function createNumberedDirs(mainDir, start = 0, end = 9) {
    await fsp.mkdir(mainDir, {recursive: true});
    await Promise.all(range(start, end + 1).map((dirNumber) => fsp.mkdir(path.join(mainDir, `${dirNumber}`), {recursive: true})));
}
