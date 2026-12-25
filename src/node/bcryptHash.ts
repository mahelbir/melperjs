import bcrypt from "bcryptjs";

import {BCRYPT_STRENGTH, buildBcryptInput} from "../helpers/node.ts";

export async function bcryptHash(plainText: string, {key = "", preHash = true, strength = BCRYPT_STRENGTH}: {key?: string; preHash?: boolean; strength?: number} = {}): Promise<string> {
    const input = buildBcryptInput(plainText, key, preHash);
    if (bcrypt.truncates(input)) {
        throw new RangeError("plainText and key exceed the 72-byte bcrypt limit; enable preHash");
    }
    return bcrypt.hash(input, strength);
}
