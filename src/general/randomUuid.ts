export function randomUuid({useDashes = true}: {useDashes?: boolean} = {}): string {
    const uuid = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, placeholder => {
        const nibble = (Math.random() * 16) | 0;
        return (placeholder === "x" ? nibble : (nibble & 0x3) | 0x8).toString(16);
    });
    return useDashes ? uuid : uuid.replaceAll("-", "");
}
