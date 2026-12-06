import {promises as fsp} from "fs";
import path from "path";

export async function clearDir(dirPath, {keepDir = true} = {}) {
    if (!keepDir) {
        await fsp.rm(dirPath, {recursive: true, force: true});
        return;
    }
    let entryNames;
    try {
        entryNames = await fsp.readdir(dirPath);
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
        await fsp.mkdir(dirPath, {recursive: true});
        return;
    }
    await Promise.all(entryNames.map((entryName) => fsp.rm(path.join(dirPath, entryName), {recursive: true, force: true})));
}
