import {promises as fsp} from "fs";

export async function clearDirectory(directoryPath, shouldKeepDirectory = true) {
    await fsp.rm(directoryPath, {recursive: true, force: true});
    if (shouldKeepDirectory) await fsp.mkdir(directoryPath, {recursive: true});
}
