export class SingleFlight<TaskKey = unknown, Settled = unknown> {
    readonly #pending = new Map<TaskKey, Promise<Settled>>();

    run(taskKey: TaskKey, startTask: () => Settled | PromiseLike<Settled>): Promise<Settled> {
        const current = this.#pending.get(taskKey);
        if (current) return current;

        // Register the promise before startTask can call run again.
        const pending = Promise.resolve().then(() => startTask());
        this.#pending.set(taskKey, pending);
        const clear = () => this.#pending.delete(taskKey);
        pending.then(clear, clear);
        return pending;
    }
}
