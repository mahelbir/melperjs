import {castString} from "./castString.js";
import {limitString} from "./limitString.js";

export function getResponseError(error, limit = 200) {
    const responseStatus = error?.response?.status;
    const responseData = error?.response?.data;
    let errorText;
    if (responseData) {
        errorText = responseStatus ? `${responseStatus}|${castString(responseData)}` : castString(responseData);
    } else {
        errorText = error?.message ?? castString(error);
    }
    return limitString(errorText.trim(), limit);
}
