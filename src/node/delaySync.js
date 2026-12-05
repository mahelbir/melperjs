import {delayBuffer} from "../helpers/node.js";

export function delaySync(delayMs) {
    Atomics.wait(delayBuffer, 0, 0, Math.max(0, Number(delayMs) || 0));
}
