export function isTransientHttpStatus(httpStatus: number | null | undefined): boolean {
    return (
        !httpStatus ||
        isNaN(httpStatus) ||
        httpStatus === 100 ||
        httpStatus === 402 ||
        httpStatus === 407 ||
        (460 <= httpStatus && httpStatus < 470) ||
        500 <= httpStatus
    );
}
