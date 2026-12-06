import bcrypt from "bcryptjs";

import {BCRYPT_STRENGTH, buildBcryptInput} from "../helpers/node.js";

export async function bcryptVerify(plainText, hash, {key = "", preHash = true, dummy = false} = {}) {
    const input = buildBcryptInput(plainText, key, preHash);
    if (dummy && !hash) {
        await bcrypt.hash(input, typeof dummy === "number" ? dummy : BCRYPT_STRENGTH);
        return false;
    }
    return bcrypt.compare(input, hash);
}
