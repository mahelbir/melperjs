import {castString} from "./castString.ts";
import {limitString} from "./limitString.ts";

type ResponseErrorLike = {message?: string; response?: {status?: unknown; data?: unknown} | null} | null | undefined;

export function getResponseError(error: unknown, limit = 200): string {
    const responseStatus = (error as ResponseErrorLike)?.response?.status;
    const responseData = (error as ResponseErrorLike)?.response?.data;
    let errorText: string;
    if (responseData) {
        errorText = responseStatus ? `${responseStatus}|${castString(responseData)}` : castString(responseData);
    } else {
        errorText = (error as ResponseErrorLike)?.message ?? castString(error);
    }
    return limitString(errorText.trim(), limit);
}
