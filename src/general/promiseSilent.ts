import {noop} from "es-toolkit/function";

export function promiseSilent(promise: unknown): Promise<void> {
    return Promise.resolve(promise).then(noop, noop);
}
