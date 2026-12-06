import {upperFirst} from "es-toolkit/string";

export function titleCase(string, {separator = " ", locale = undefined} = {}) {
    const capitalizeWord = locale
        ? (word) => word.charAt(0).toLocaleUpperCase(locale) + word.slice(1)
        : upperFirst;
    return (string || "").split(separator).map(capitalizeWord).join(separator);
}
