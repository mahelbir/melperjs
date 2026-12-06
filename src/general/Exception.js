import {isBlank} from "./isBlank.js";

export function Exception(message, {response = {}, name = null} = {}) {
    const error = Reflect.construct(Error, [message], Exception);
    error.name = name || "Exception";
    error.response = response;
    if (isBlank(response)) {
        error.response = {};
    }
    return error;
}

Exception.prototype = Object.create(Error.prototype, {
    constructor: {value: Exception, writable: true, configurable: true}
});
