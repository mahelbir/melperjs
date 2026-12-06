export function Exception(message, {response = {}, name = null, cause = undefined} = {}) {
    const error = Reflect.construct(Error, cause === undefined ? [message] : [message, {cause}], Exception);
    error.name = name || "Exception";
    error.response = response ?? {};
    return error;
}

Exception.prototype = Object.create(Error.prototype, {
    constructor: {value: Exception, writable: true, configurable: true}
});
