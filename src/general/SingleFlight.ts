class TaskNode extends Map<unknown, TaskNode> {
    pending?: Promise<unknown>;
}

export class SingleFlight<TaskKey = unknown, Settled = unknown> {
    readonly #tasksAuto = new TaskNode();
    readonly #tasksByKey = new TaskNode();

    runAuto<TaskArgs extends unknown[], TaskResult extends Settled>(
        startTask: (...taskArgs: TaskArgs) => TaskResult | PromiseLike<TaskResult>,
        ...taskArgs: TaskArgs
    ): Promise<TaskResult> {
        return this.#run(this.#tasksAuto, [startTask, ...taskArgs], () => startTask(...taskArgs));
    }

    getAuto<TaskArgs extends unknown[], TaskResult extends Settled>(
        startTask: (...taskArgs: TaskArgs) => TaskResult | PromiseLike<TaskResult>,
        ...taskArgs: TaskArgs
    ): Promise<TaskResult> | undefined {
        let taskNode = this.#tasksAuto.get(startTask);
        for (const taskArg of taskArgs) {
            if (!taskNode) return undefined;
            taskNode = taskNode.get(taskArg);
        }
        return taskNode?.pending as Promise<TaskResult> | undefined;
    }

    runByKey(taskKey: TaskKey, startTask: () => Settled | PromiseLike<Settled>): Promise<Settled> {
        return this.#run(this.#tasksByKey, [taskKey], startTask);
    }

    getByKey(taskKey: TaskKey): Promise<Settled> | undefined {
        return this.#tasksByKey.get(taskKey)?.pending as Promise<Settled> | undefined;
    }

    #run<TaskResult>(root: TaskNode, taskKeys: unknown[], startTask: () => TaskResult | PromiseLike<TaskResult>): Promise<TaskResult> {
        let taskNode = root;
        const taskPath: [TaskNode, unknown][] = [];
        for (const taskKey of taskKeys) {
            taskPath.push([taskNode, taskKey]);
            let child = taskNode.get(taskKey);
            if (!child) {
                child = new TaskNode();
                taskNode.set(taskKey, child);
            }
            taskNode = child;
        }
        if (taskNode.pending) return taskNode.pending as Promise<TaskResult>;

        const taskPromise = Promise.resolve().then(() => startTask());
        taskNode.pending = taskPromise;
        const clearTask = () => {
            taskNode.pending = undefined;
            for (const [parent, taskKey] of taskPath.reverse()) {
                if (taskNode.pending || taskNode.size) break;
                parent.delete(taskKey);
                taskNode = parent;
            }
        };
        taskPromise.then(clearTask, clearTask);
        return taskPromise;
    }
}
