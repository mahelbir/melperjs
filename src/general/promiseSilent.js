import {noop} from "es-toolkit/function";

export function promiseSilent(promise) {
    return Promise.resolve(promise).then(noop, noop);
}
