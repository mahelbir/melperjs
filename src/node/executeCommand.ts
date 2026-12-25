import {COMMAND_MAX_BUFFER, execAsync} from "../helpers/node.ts";

export interface CommandResult {
    pid: number | undefined;
    exitCode: number | null;
    stdout: string;
    stderr: string;
}

interface CommandError {
    code?: unknown;
    stdout: string;
    stderr: string;
    result: CommandResult;
}

export async function executeCommand(command: string, {throwOnNonZeroExitCode = true}: {throwOnNonZeroExitCode?: boolean} = {}): Promise<CommandResult> {
    const execution = execAsync(command, {maxBuffer: COMMAND_MAX_BUFFER});
    const buildCommandResult = ({stdout, stderr}: {stdout: string; stderr: string}): CommandResult => ({
        pid: execution.child.pid,
        exitCode: execution.child.exitCode,
        stdout: stdout.trim(),
        stderr: stderr.trim()
    });
    try {
        return buildCommandResult(await execution);
    } catch (error) {
        (error as CommandError).result = buildCommandResult(error as CommandError);
        if (throwOnNonZeroExitCode || !Number.isInteger((error as CommandError).code)) throw error;
        return (error as CommandError).result;
    }
}
