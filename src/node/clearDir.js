import {promises as fsp} from "fs";

export async function clearDir(dirPath, {keepDir = true} = {}) {
    await fsp.rm(dirPath, {recursive: true, force: true});
    if (keepDir) await fsp.mkdir(dirPath, {recursive: true});
}
