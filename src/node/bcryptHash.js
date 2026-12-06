import bcrypt from "bcryptjs";

import {BCRYPT_STRENGTH, buildBcryptInput} from "../helpers/node.js";

export async function bcryptHash(plainText, {key = "", preHash = true, strength = BCRYPT_STRENGTH} = {}) {
    const input = buildBcryptInput(plainText, key, preHash);
    if (bcrypt.truncates(input)) {
        throw new RangeError("plainText and key exceed the 72-byte bcrypt limit; enable preHash");
    }
    return bcrypt.hash(input, strength);
}
