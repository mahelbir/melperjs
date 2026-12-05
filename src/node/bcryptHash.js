import bcrypt from "bcryptjs";

import {BCRYPT_STRENGTH, bcryptInput} from "../helpers/node.js";

export async function bcryptHash(plainText, {key = "", preHash = true, strength = BCRYPT_STRENGTH} = {}) {
    return bcrypt.hash(bcryptInput(plainText, key, preHash), strength);
}
