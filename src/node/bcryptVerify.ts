import bcrypt from "bcryptjs";

import {BCRYPT_STRENGTH, buildBcryptInput} from "../helpers/node.ts";

export async function bcryptVerify(plainText: string, hash: string | null | undefined, {key = "", preHash = true, dummy = false}: {key?: string; preHash?: boolean; dummy?: boolean | number} = {}): Promise<boolean> {
    const input = buildBcryptInput(plainText, key, preHash);
    if (dummy && !hash) {
        await bcrypt.hash(input, typeof dummy === "number" ? dummy : BCRYPT_STRENGTH);
        return false;
    }
    return bcrypt.compare(input, hash as string);
}
