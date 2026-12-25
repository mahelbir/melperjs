import crypto from "crypto";

export function secureRandomUuid({useDashes = true}: {useDashes?: boolean} = {}): string {
    const uuid = crypto.randomUUID();
    return useDashes ? uuid : uuid.replaceAll("-", "");
}
