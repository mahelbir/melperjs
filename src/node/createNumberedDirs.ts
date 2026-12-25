import {promises as fsp} from "fs";
import path from "path";
import {range} from "es-toolkit/math";

export async function createNumberedDirs(parentDir: string, start = 0, end = 9): Promise<void> {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
        throw new TypeError(`start and end must be safe integers, got ${start} and ${end}`);
    }
    if (start > end) {
        throw new RangeError(`end must not be less than start, got ${start} and ${end}`);
    }
    await fsp.mkdir(parentDir, {recursive: true});
    await Promise.all(range(start, end + 1).map((dirNumber) => fsp.mkdir(path.join(parentDir, `${dirNumber}`), {recursive: true})));
}
