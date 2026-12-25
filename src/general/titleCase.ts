import {upperFirst} from "es-toolkit/string";

export function titleCase(string: string | null | undefined, {separator = " ", locale = undefined}: {separator?: string; locale?: string | undefined} = {}): string {
    const capitalizeWord = locale
        ? (word: string) => word.charAt(0).toLocaleUpperCase(locale) + word.slice(1)
        : upperFirst;
    return (string || "").split(separator).map(capitalizeWord).join(separator);
}
