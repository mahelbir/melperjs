type ExceptionOptions = {
    response?: unknown;
    name?: string | null;
    cause?: unknown;
};

declare class Exception extends Error {
    constructor(message: string, options?: ExceptionOptions);
    response: any;
    cause?: unknown;
}

function Exception(message: string, {response = {}, name = null, cause = undefined}: ExceptionOptions = {}): Exception {
    const error = Reflect.construct(Error, cause === undefined ? [message] : [message, {cause}], new.target ?? Exception) as Exception;
    error.name = name || "Exception";
    error.response = response ?? {};
    return error;
}

(Exception as {prototype: Exception}).prototype = Object.create(Error.prototype, {
    constructor: {value: Exception, writable: true, configurable: true}
});
Object.setPrototypeOf(Exception, Error);

export {Exception};
