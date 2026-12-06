import {COMMAND_MAX_BUFFER, execAsync} from "../helpers/node.js";

export async function executeCommand(command, {throwOnNonZeroExitCode = true} = {}) {
    const execution = execAsync(command, {maxBuffer: COMMAND_MAX_BUFFER});
    const buildCommandResult = ({stdout, stderr}) => ({
        pid: execution.child.pid,
        exitCode: execution.child.exitCode,
        stdout: stdout.trim(),
        stderr: stderr.trim()
    });
    try {
        return buildCommandResult(await execution);
    } catch (error) {
        error.result = buildCommandResult(error);
        if (throwOnNonZeroExitCode || !Number.isInteger(error.code)) throw error;
        return error.result;
    }
}
