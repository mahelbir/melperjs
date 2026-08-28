import {delayBuffer} from "../helpers/node.js";

export function delaySync(milliseconds) {
    Atomics.wait(delayBuffer, 0, 0, Math.max(0, Number(milliseconds) || 0));
}
