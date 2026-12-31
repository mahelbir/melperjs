import {partition} from "es-toolkit/array";
import {limitAsync} from "es-toolkit/promise";

type SettleOptions = {concurrency?: number};

export function settleAll<const Tasks extends readonly unknown[]>(tasks: Tasks): Promise<{-readonly [Index in keyof Tasks]: Awaited<Tasks[Index]>}>;
export function settleAll<Input, Output>(inputs: readonly Input[], run: (input: Input, index: number) => Output, options?: SettleOptions): Promise<Awaited<Output>[]>;
export async function settleAll<Input>(inputs: readonly Input[], run?: (input: Input, index: number) => unknown, {concurrency = Infinity}: SettleOptions = {}): Promise<unknown[]> {
    let tasks: readonly unknown[] = inputs;
    if (run !== undefined) {
        if (concurrency !== Infinity && (!Number.isSafeInteger(concurrency) || concurrency < 1)) {
            throw new RangeError("concurrency must be a positive safe integer or Infinity");
        }
        const runTask = async (input: Input, index: number) => run(input, index);
        tasks = Array.from(inputs).map(concurrency === Infinity ? runTask : limitAsync(runTask, concurrency));
    }
    const [fulfilled, rejected] = partition(await Promise.allSettled(tasks), (outcome) => outcome.status === "fulfilled");
    if (rejected.length) throw new AggregateError(rejected.map((failure) => failure.reason), "One or more tasks failed");
    return fulfilled.map((success) => success.value);
}
