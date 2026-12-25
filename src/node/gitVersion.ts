import {execFileAsync} from "../helpers/node.ts";

export async function gitVersion({timeZone = "UTC", fallbackVersion}: {timeZone?: string; fallbackVersion?: string | undefined} = {}): Promise<string> {
    const commitDateFormat = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    });
    try {
        const {stdout} = await execFileAsync("git", ["show", "-s", "--no-show-signature", "--format=%ct", "HEAD"], {encoding: "utf8"});
        const timestamp = parseInt(stdout.trim(), 10);
        if (isNaN(timestamp)) throw new Error(`Unexpected git commit timestamp: ${stdout.trim()}`);
        const commitDateParts = Object.fromEntries(
            commitDateFormat.formatToParts(new Date(timestamp * 1000)).map(({type, value}) => [type, value])
        );
        return `${commitDateParts.year}${commitDateParts.month}${commitDateParts.day}.${commitDateParts.hour}${commitDateParts.minute}`;
    } catch (error) {
        if (fallbackVersion === undefined) throw error;
        return fallbackVersion;
    }
}
