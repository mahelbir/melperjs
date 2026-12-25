import {hash} from "./hash.ts";

export function sha256(hashInput: string | Uint8Array, length: number | null | undefined = undefined): string {
    return hash("sha256", hashInput, length);
}
