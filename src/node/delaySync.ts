import {delayBuffer} from "../helpers/node.ts";

export function delaySync(delayMs: number): void {
    Atomics.wait(delayBuffer, 0, 0, Math.max(0, Number(delayMs) || 0));
}
