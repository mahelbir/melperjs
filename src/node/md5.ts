import {hash} from "./hash.ts";

export function md5(hashInput: string | Uint8Array, length: number | null | undefined = undefined): string {
    return hash("md5", hashInput, length);
}
