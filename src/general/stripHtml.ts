import xss from "xss";

export function stripHtml(string: string | null | undefined): string {
    return xss(string || "", {
        whiteList: {},
        stripIgnoreTag: true,
        stripIgnoreTagBody: ["script", "style", "iframe", "object", "embed", "form"],
        css: false
    });
}
