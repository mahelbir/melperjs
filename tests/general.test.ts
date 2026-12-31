import {describe, it} from "node:test";
import assert from "node:assert/strict";
import {delay} from "es-toolkit/promise";
import {AbortError, TimeoutError} from "es-toolkit/error";

import {
    CONSTANTS,
    Exception,
    forever,
    unixTime,
    sleep,
    promiseTimeout,
    promiseSilent,
    settleAll,
    SingleFlight,
    retry,
    isValidUrl,
    splitTrim,
    isBlank,
    titleCase,
    isInt32,
    isPositiveNumber,
    coerceObjectNumbers,
    coerceObjectIntegers,
    coerceObjectStrings,
    getChangedValues,
    type ChangedValues,
    findNodeByKey,
    waitForProperty,
    shuffleObject,
    deepFreeze,
    unwrapDefault,
    castString,
    limitString,
    maskString,
    stripHtml,
    shuffleString,
    randomBoolean,
    randomString,
    randomHex,
    randomInteger,
    randomFloat,
    randomUuid,
    randomWeighted,
    randomElement,
    mulberry32,
    hexFromSeed,
    fnv1a,
    cookiesFromResponse,
    cookiesToHeader,
    cookiesFromHeader,
    isTransientHttpStatus,
    getResponseError,
    normalizeProxy,
    parseProxy,
    proxyValue,
    MemoryStore
} from "../src/general.ts";
import type {ParsedProxy} from "../src/general.ts";


const waitForNextTurn = () => new Promise((resolve) => setImmediate(resolve));


describe("CONSTANTS", () => {
    it("exposes the expected character sets and int32 limits", () => {
        assert.equal(CONSTANTS.LOWER_CASE, "abcdefghijklmnopqrstuvwxyz");
        assert.equal(CONSTANTS.UPPER_CASE, "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
        assert.equal(CONSTANTS.HEXADECIMAL, "0123456789abcdef");
        assert.equal(CONSTANTS.NUMBERS, "0123456789");
        assert.equal(CONSTANTS.INT32_MIN, -2147483648);
        assert.equal(CONSTANTS.INT32_MAX, 2147483647);
    });

    it("is frozen", () => {
        assert.ok(Object.isFrozen(CONSTANTS));
    });
});


describe("Exception", () => {
    it("returns an Error with default name and empty response", () => {
        const err = Exception("boom");
        assert.ok(err instanceof Error);
        assert.equal(err.message, "boom");
        assert.equal(err.name, "Exception");
        assert.deepEqual(err.response, {});
    });

    it("honors custom name and response", () => {
        const err = Exception("nope", {response: {status: 404, data: "x"}, name: "NotFound"});
        assert.equal(err.name, "NotFound");
        assert.equal(err.response.status, 404);
        assert.equal(err.response.data, "x");
    });

    it("normalizes empty or nullish response to {}", () => {
        assert.deepEqual(Exception("e", {response: null}).response, {});
        assert.deepEqual(Exception("e", {response: undefined}).response, {});
        assert.deepEqual(Exception("e", {response: {}}).response, {});
    });

    it("works with and without new and passes instanceof Exception", () => {
        const plainError = Exception("plain", {response: {status: 500}});
        const constructedError = new Exception("constructed", {response: {status: 500}});
        for (const error of [plainError, constructedError]) {
            assert.ok(error instanceof Exception);
            assert.ok(error instanceof Error);
            assert.equal(error.response.status, 500);
            assert.match(error.stack as string, /Exception/);
        }
        assert.equal(constructedError.message, "constructed");
        assert.ok(!(new Error("x") instanceof Exception));
    });

    it("keeps a response object without own keys and passes cause", () => {
        const response = new Response("body", {status: 503});
        const cause = new Error("root");
        const error = Exception("x", {response, cause});
        assert.strictEqual(error.response, response);
        assert.strictEqual(error.cause, cause);
        assert.equal(Object.hasOwn(Exception("y"), "cause"), false);
    });

    it("gives a derived class its own instance", () => {
        class HttpException extends Exception {
            describeStatus() {
                return `${this.message}: ${this.response.status}`;
            }
        }
        class NotFoundException extends HttpException {}

        const error = new NotFoundException("nope", {response: {status: 404}});
        for (const ErrorClass of [NotFoundException, HttpException, Exception, Error]) {
            assert.ok(error instanceof ErrorClass);
        }
        assert.strictEqual(error.constructor, NotFoundException);
        assert.equal(error.describeStatus(), "nope: 404");
        assert.equal(error.name, "Exception");
        assert.ok(!(new Exception("x") instanceof HttpException));
    });

    it("inherits the static members of Error", () => {
        class HttpException extends Exception {}

        for (const ErrorClass of [Exception, HttpException]) {
            const stackHolder: {stack?: string} = {};
            ErrorClass.captureStackTrace(stackHolder);
            assert.equal(typeof stackHolder.stack, "string");
            assert.equal(ErrorClass.stackTraceLimit, Error.stackTraceLimit);
        }
    });
});


describe("forever", () => {
    it("rejects when cooldown is not positive", async () => {
        await assert.rejects(forever(async () => {}, 0), /positive number/);
        await assert.rejects(forever(async () => {}, -1), /positive number/);
        await assert.rejects(forever(async () => {}, null as never), /positive number/);
    });

    it("stops without waiting the delay when onError throws, after running onFinally", async () => {
        let onFinallyCount = 0;
        const start = Date.now();
        await assert.rejects(
            forever(async () => {
                throw new Error("task");
            }, 10_000, {
                onError: () => {
                    throw new Error("stop");
                },
                onFinally: () => {
                    onFinallyCount++;
                }
            }),
            /stop/
        );
        assert.equal(onFinallyCount, 1);
        assert.ok(Date.now() - start < 1000);
    });

    it("waits the delay that task, onError or onFinally returns, after async callbacks settle", async (t) => {
        const startTimer = globalThis.setTimeout;
        const waitedDelays: number[] = [];
        t.mock.method(globalThis, "setTimeout", ((callback: () => void, delayMs: number) => {
            waitedDelays.push(delayMs);
            return startTimer(callback, 0);
        }) as never);
        const fatalError = new Error("fatal");
        const taskOutcomes = [undefined, 5, new Error("recoverable"), undefined, fatalError];
        let taskCount = 0;
        let onFinallySettledCount = 0;
        await assert.rejects(
            forever(async () => {
                const taskOutcome = taskOutcomes[taskCount++];
                if (taskOutcome instanceof Error) throw taskOutcome;
                return taskOutcome;
            }, 100, {
                onError: async (error) => {
                    await waitForNextTurn();
                    if (error === fatalError) throw error;
                    return 30;
                },
                onFinally: async () => {
                    await waitForNextTurn();
                    onFinallySettledCount++;
                    return taskCount === 4 ? 12 : undefined;
                }
            }),
            (error) => error === fatalError
        );
        assert.deepEqual(waitedDelays, [100, 5, 30, 12]);
        assert.equal(onFinallySettledCount, 5);
    });
});


describe("unixTime", () => {
    it("unixTime() returns integer seconds close to Date.now()/1000", () => {
        const t = unixTime();
        assert.ok(Number.isInteger(t));
        assert.ok(Math.abs(t - Math.floor(Date.now() / 1000)) <= 1);
    });
});


describe("sleep", () => {
    it("waits the given milliseconds, not seconds, and resolves with undefined", async () => {
        const start = Date.now();
        assert.equal(await sleep(60), undefined);
        const elapsedMs = Date.now() - start;
        assert.ok(elapsedMs >= 50 && elapsedMs < 1000, `waited ${elapsedMs}ms`);
    });

    it("resolves without waiting for zero, negative and non-numeric delays", async () => {
        const start = Date.now();
        await sleep(0);
        await sleep(-5);
        await sleep(undefined as never);
        assert.ok(Date.now() - start < 100);
    });

    it("rejects with AbortError when the signal aborts", async () => {
        const controller = new AbortController();
        const start = Date.now();
        setTimeout(() => controller.abort(), 20);
        await assert.rejects(sleep(5000, {signal: controller.signal}), AbortError);
        assert.ok(Date.now() - start < 1000);
    });
});


describe("promiseTimeout / promiseSilent", () => {
    it("resolves when the inner promise wins the race", async () => {
        const value = await promiseTimeout(Promise.resolve(42), 200);
        assert.equal(value, 42);
    });

    it("rejects when the timeout wins", async () => {
        await assert.rejects(promiseTimeout(delay(500), 50), /timed out/);
    });

    it("promiseSilent swallows rejections", async () => {
        await promiseSilent(Promise.reject(new Error("ignored")));
    });

    it("promiseTimeout rejects with es-toolkit's TimeoutError and validates timeoutMs", async () => {
        await assert.rejects(promiseTimeout(delay(200), 20), TimeoutError);
        await assert.rejects(promiseTimeout(Promise.resolve(1), undefined as never), RangeError);
        await assert.rejects(promiseTimeout(Promise.resolve(1), 0), RangeError);
        assert.equal(await promiseTimeout(5, 50), 5);
    });

    it("promiseSilent returns a promise for non-promise and nullish input", async () => {
        assert.equal(await promiseSilent(5), undefined);
        assert.equal(await promiseSilent(undefined), undefined);
        assert.ok(promiseSilent(null) instanceof Promise);
    });
});


describe("settleAll", () => {
    it("keeps mixed promise results in input order and handles empty input", async () => {
        const taskResults: [number, string] = await settleAll([waitForNextTurn().then(() => 42), Promise.resolve("ok")]);
        assert.deepEqual(taskResults, [42, "ok"]);
        assert.deepEqual(await settleAll([]), []);
    });

    it("waits for late tasks and reports all rejection reasons in input order", async () => {
        const firstError = new Error("first");
        const lateTask = waitForNextTurn().then(() => { throw firstError; });
        await assert.rejects(settleAll([lateTask, Promise.resolve(2), Promise.reject("last")]), (error) => {
            assert.ok(error instanceof AggregateError);
            assert.deepEqual(error.errors, [firstError, "last"]);
            return true;
        });
    });

    it("continues after synchronous throws and waits for successful work before rejecting", async () => {
        const completedIds: number[] = [];
        const tasks = settleAll([1, 2, 3], (taskId) => {
            if (taskId === 1) throw new Error("sync");
            if (taskId === 2) return Promise.reject(new Error("async"));
            return waitForNextTurn().then(() => completedIds.push(taskId));
        });
        await assert.rejects(tasks, (error) => {
            assert.ok(error instanceof AggregateError);
            assert.deepEqual(error.errors.map((failure) => failure.message), ["sync", "async"]);
            assert.deepEqual(completedIds, [3]);
            return true;
        });
    });

    it("bounds active calls and returns mapped values in order", async () => {
        let activeTasks = 0;
        let peakTasks = 0;
        const taskResults: number[] = await settleAll([10, 20, 30, 40], async (taskId, index) => {
            peakTasks = Math.max(peakTasks, ++activeTasks);
            await waitForNextTurn();
            activeTasks--;
            return taskId + index;
        }, {concurrency: 2});
        assert.equal(peakTasks, 2);
        assert.deepEqual(taskResults, [10, 21, 32, 43]);
    });

    it("runs only the original inputs even when the callback edits the array", async () => {
        const taskIds = [1, 2];
        const completedIds = await settleAll(taskIds, (taskId) => {
            if (taskId === 1) taskIds.splice(1, 1, 3, 4);
            return taskId;
        });
        assert.deepEqual(completedIds, [1, 2]);
    });

    it("releases a slot after failure and rejects invalid limits before starting work", async () => {
        const startedIds: number[] = [];
        const runTask = (taskId: number) => {
            startedIds.push(taskId);
            if (taskId === 1) throw new Error("failed");
            return taskId;
        };
        for (const concurrency of [0, -1, 1.5, NaN]) {
            await assert.rejects(settleAll([2], runTask, {concurrency}), RangeError);
        }
        await assert.rejects(settleAll([1, 2], runTask, {concurrency: 1}), AggregateError);
        assert.deepEqual(startedIds, [1, 2]);
    });
});

describe("SingleFlight", () => {
    it("runs 100 overlapping calls once per function and argument list", async () => {
        const flights = new SingleFlight();
        let taskStarts = 0;
        const loadUser = async (userId: number, language: string) => {
            taskStarts++;
            return `${userId}:${language}`;
        };
        const userRead: Promise<string> = flights.runAuto(loadUser, 42, "tr");
        for (let callIndex = 1; callIndex < 100; callIndex++) {
            assert.equal(flights.runAuto(loadUser, 42, "tr"), userRead);
        }
        const userEnglish = flights.runAuto(loadUser, 42, "en");
        const userOther = flights.runAuto(loadUser, 43, "tr");
        assert.deepEqual(await Promise.all([userRead, userEnglish, userOther]), ["42:tr", "42:en", "43:tr"]);
        assert.equal(taskStarts, 3);
        assert.equal(await flights.runAuto(loadUser, 42, "tr"), "42:tr");
        assert.equal(taskStarts, 4);
    });

    it("matches functions and object arguments by reference and keeps manual keys separate", async () => {
        const flights = new SingleFlight();
        const createReader = (source: string) => function readUser(user: {id: number}) {
            return `${source}:${user.id}`;
        };
        const readLocal = createReader("local");
        const readRemote = createReader("remote");
        const user = {id: 42};
        const userLocal = flights.runAuto(readLocal, user);
        assert.equal(flights.runAuto(readLocal, user), userLocal);
        assert.equal(flights.getAuto(readLocal, user), userLocal);
        assert.equal(flights.getAuto(readLocal, {...user}), undefined);
        assert.equal(flights.getAuto(readRemote, user), undefined);
        assert.notEqual(flights.runAuto(readLocal, {...user}), userLocal);
        assert.equal(await flights.runAuto(readRemote, user), "remote:42");

        const loadUsers = () => 42;
        const usersAuto = flights.runAuto(loadUsers);
        assert.equal(flights.getByKey(loadUsers), undefined);
        const usersByKey = flights.runByKey(loadUsers, () => 43);
        assert.equal(flights.getAuto(loadUsers), usersAuto);
        assert.equal(flights.getByKey(loadUsers), usersByKey);
        const otherFlights = new SingleFlight();
        assert.equal(otherFlights.getAuto(loadUsers), undefined);
        assert.equal(otherFlights.getByKey(loadUsers), undefined);
        assert.deepEqual(await Promise.all([usersAuto, usersByKey]), [42, 43]);
    });

    it("keeps shorter and longer argument lists independent when one finishes", async () => {
        const flights = new SingleFlight();
        let finishRead!: (userId: number) => void;
        const userRead = new Promise<number>((resolve) => { finishRead = resolve; });
        const readUsers = (...userIds: (number | undefined)[]) => userIds.length === 1 ? userRead : userIds.length;
        const pendingRead = flights.runAuto(readUsers, 42);
        assert.equal(flights.getAuto(readUsers), undefined);
        assert.equal(flights.getAuto(readUsers, 42, undefined), undefined);
        const readEmpty = flights.runAuto(readUsers);
        const readPair = flights.runAuto(readUsers, 42, undefined);
        assert.equal(flights.getAuto(readUsers, 42, undefined), readPair);
        assert.equal(flights.getAuto(readUsers, undefined, 42), undefined);
        assert.deepEqual(await Promise.all([readEmpty, readPair]), [0, 2]);
        assert.equal(flights.getAuto(readUsers), undefined);
        assert.equal(flights.getAuto(readUsers, 42), pendingRead);
        assert.equal(flights.runAuto(readUsers, 42), pendingRead);
        finishRead(42);
        assert.equal(await pendingRead, 42);
    });

    it("shares falsy results without mixing arguments or caching settled tasks", async () => {
        const flights = new SingleFlight();
        const echoTask = (taskInput: unknown) => taskInput;
        const taskInputs = [0, false, "", null, undefined, NaN];
        const taskPromises = taskInputs.map((taskInput) => flights.runAuto(echoTask, taskInput));
        for (const [taskIndex, taskInput] of taskInputs.entries()) {
            assert.equal(flights.runAuto(echoTask, taskInput), taskPromises[taskIndex]);
            assert.equal(flights.getAuto(echoTask, taskInput), taskPromises[taskIndex]);
        }
        assert.deepEqual(await Promise.all(taskPromises), taskInputs);
        for (const [taskIndex, taskInput] of taskInputs.entries()) {
            assert.notEqual(flights.runAuto(echoTask, taskInput), taskPromises[taskIndex]);
        }
    });

    it("shares an automatic task failure and starts a new attempt after rejection", async () => {
        const flights = new SingleFlight();
        let taskAttempts = 0;
        const loadUser = async (userId: number) => {
            if (++taskAttempts === 1) throw new Error("unavailable");
            return userId;
        };
        const userRead = flights.runAuto(loadUser, 42);
        assert.equal(flights.runAuto(loadUser, 42), userRead);
        await assert.rejects(userRead, /unavailable/);
        assert.equal(flights.getAuto(loadUser, 42), undefined);
        assert.equal(await flights.runAuto(loadUser, 42), 42);
    });

    it("looks up the exact automatic promise without starting a task", async () => {
        const flights = new SingleFlight();
        let taskStarts = 0;
        const loadUser = async (userId: number): Promise<number> => {
            taskStarts++;
            assert.equal(flights.getAuto(loadUser, userId), userRead);
            return userId;
        };
        assert.equal(flights.getAuto(loadUser, 42), undefined);
        await waitForNextTurn();
        assert.equal(taskStarts, 0);

        const userRead = flights.runAuto(loadUser, 42);
        const userPending: Promise<number> | undefined = flights.getAuto(loadUser, 42);
        assert.equal(userPending, userRead);
        assert.equal(await userRead, 42);
        assert.equal(flights.getAuto(loadUser, 42), undefined);
        assert.equal(taskStarts, 1);
    });

    it("releases the automatic key after a synchronous throw", async () => {
        const flights = new SingleFlight();
        let taskAttempts = 0;
        const loadUser = () => {
            if (++taskAttempts === 1) throw new Error("unavailable");
            return 42;
        };
        const userRead = flights.runAuto(loadUser);
        assert.equal(flights.getAuto(loadUser), userRead);
        await assert.rejects(userRead, /unavailable/);
        assert.equal(flights.getAuto(loadUser), undefined);
        assert.equal(await flights.runAuto(loadUser), 42);
        assert.equal(taskAttempts, 2);
    });

    it("shares one pending promise and starts fresh after success", async () => {
        const flights = new SingleFlight<string, number>();
        let finish!: (value: number) => void;
        const pending = new Promise<number>((resolve) => { finish = resolve; });
        let starts = 0;
        const first = flights.runByKey("a", () => {
            starts++;
            return pending;
        });
        await waitForNextTurn();
        const second = flights.runByKey("a", () => {
            starts++;
            return 0;
        });
        assert.equal(second, first);
        finish(42);
        assert.equal(await second, 42);
        assert.equal(starts, 1);
        assert.equal(await flights.runByKey("a", () => 43), 43);
    });

    it("keeps different keys and different instances independent", async () => {
        const flights = new SingleFlight();
        const other = new SingleFlight();
        const results = await Promise.all([
            flights.runByKey("a", () => 1),
            flights.runByKey("b", () => 2),
            other.runByKey("a", () => 3),
        ]);
        assert.deepEqual(results, [1, 2, 3]);
    });

    it("shares a rejection and lets the next call retry", async () => {
        const flights = new SingleFlight();
        const error = new Error("failed");
        const first = flights.runByKey("a", () => Promise.reject(error));
        const second = flights.runByKey("a", () => 0);
        assert.equal(second, first);
        assert.equal(flights.getByKey("a"), first);
        await assert.rejects(second, (reason) => reason === error);
        assert.equal(flights.getByKey("a"), undefined);
        assert.equal(await flights.runByKey("a", () => 1), 1);
    });

    it("turns a synchronous throw into a rejection and releases the key", async () => {
        const flights = new SingleFlight();
        const error = new Error("failed");
        const result = flights.runByKey("a", () => { throw error; });
        assert.equal(flights.getByKey("a"), result);
        await assert.rejects(result, (reason) => reason === error);
        assert.equal(flights.getByKey("a"), undefined);
        assert.equal(await flights.runByKey("a", () => 1), 1);
    });

    it("shares the pending promise even when startTask calls run again", async () => {
        const flights = new SingleFlight<string, number>();
        let nested: Promise<number> | undefined;
        const first = flights.runByKey("a", () => {
            nested = flights.runByKey("a", () => 0);
            return 1;
        });
        assert.equal(await first, 1);
        assert.equal(nested, first);
    });

    it("looks up a pending task by key before and during execution", async () => {
        const flights = new SingleFlight<object, number>();
        const user = {id: 42};
        let taskStarts = 0;
        assert.equal(flights.getByKey(user), undefined);
        const userRead = flights.runByKey(user, () => {
            taskStarts++;
            assert.equal(flights.getByKey(user), userRead);
            return user.id;
        });
        const userPending: Promise<number> | undefined = flights.getByKey(user);
        assert.equal(userPending, userRead);
        assert.equal(flights.getByKey({...user}), undefined);
        assert.equal(await userRead, 42);
        assert.equal(flights.getByKey(user), undefined);
        assert.equal(taskStarts, 1);
    });
});


describe("retry", () => {
    it("returns the first successful result", async () => {
        let calls = 0;
        const result = await retry(async () => {
            calls++;
            if (calls < 2) throw new Error("fail");
            return "ok";
        }, {maxAttempts: 5});
        assert.equal(result, "ok");
        assert.equal(calls, 2);
    });

    it("invokes onError on each failure and rethrows after attempts are exhausted", async () => {
        const errors: [number, string][] = [];
        await assert.rejects(
            retry(
                async () => {throw new Error("nope");},
                {maxAttempts: 3, onError: (error, attempt) => errors.push([attempt, (error as Error).message])}
            ),
            /nope/
        );
        assert.equal(errors.length, 3);
        assert.deepEqual(errors[0], [1, "nope"]);
    });

    it("waits delayMs between attempts but not after the last", async () => {
        const start = Date.now();
        await assert.rejects(retry(async () => {throw new Error("x");}, {maxAttempts: 3, delayMs: 30}));
        const elapsed = Date.now() - start;
        assert.ok(elapsed >= 55, `expected >=55ms, got ${elapsed}ms`);
        assert.ok(elapsed < 120, `expected <120ms, got ${elapsed}ms`);
    });

    it("applies exponential backoff when backoffFactor > 1", async () => {
        // 4 attempts, delayMs=10, factor=2 → delays of 10, 20, 40 = 70ms total
        const start = Date.now();
        await assert.rejects(retry(async () => {throw new Error("x");}, {maxAttempts: 4, delayMs: 10, backoffFactor: 2}));
        const elapsed = Date.now() - start;
        assert.ok(elapsed >= 65, `expected >=65ms, got ${elapsed}ms`);
        assert.ok(elapsed < 130, `expected <130ms, got ${elapsed}ms`);
    });

    it("rejects without running the task when the signal is already aborted", async () => {
        const controller = new AbortController();
        controller.abort();
        let calls = 0;
        await assert.rejects(
            retry(async () => {calls++;}, {maxAttempts: 3, signal: controller.signal}),
            /aborted/
        );
        assert.equal(calls, 0);
    });

    it("stops waiting between attempts when the signal aborts", async () => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 30);
        const start = Date.now();
        await assert.rejects(
            retry(async () => {throw new Error("x");}, {maxAttempts: 10, delayMs: 500, signal: controller.signal}),
            /aborted/
        );
        assert.ok(Date.now() - start < 200, "abort should cut the delay short");
    });

    it("rejects a maxAttempts that is not a positive integer or Infinity", async () => {
        for (const maxAttempts of [0, -1, NaN, 1.5]) {
            await assert.rejects(retry(async () => "ok", {maxAttempts}), RangeError);
        }
        assert.equal(await retry(async () => "ok", {maxAttempts: Infinity}), "ok");
    });

    it("rejects with the signal's reason when aborted", async () => {
        const controller = new AbortController();
        const reason = new Error("stopped by caller");
        controller.abort(reason);
        await assert.rejects(retry(async () => "ok", {signal: controller.signal}), (error) => error === reason);
    });

    it("runs the task once by default and starts no timer without delayMs", async (t) => {
        const setTimeoutMock = t.mock.method(globalThis, "setTimeout");
        let taskCount = 0;
        const failingTask = async () => {
            taskCount++;
            throw new Error("x");
        };
        await assert.rejects(retry(failingTask));
        assert.equal(taskCount, 1);
        await assert.rejects(retry(failingTask, {maxAttempts: 3}));
        assert.equal(taskCount, 4);
        assert.equal(setTimeoutMock.mock.callCount(), 0);
    });

    it("starts the next attempt after an async onError settles", async () => {
        const retryEvents: string[] = [];
        await assert.rejects(retry(async () => {
            retryEvents.push("task");
            throw new Error("x");
        }, {
            maxAttempts: 2,
            onError: async () => {
                await waitForNextTurn();
                retryEvents.push("onError settled");
            }
        }));
        assert.deepEqual(retryEvents, ["task", "onError settled", "task", "onError settled"]);
    });
});


describe("isValidUrl", () => {
    it("returns true for valid URLs", () => {
        assert.equal(isValidUrl("https://example.com"), true);
        assert.equal(isValidUrl("http://localhost:3000/path?x=1"), true);
    });

    it("returns false for invalid URLs", () => {
        assert.equal(isValidUrl("not a url"), false);
        assert.equal(isValidUrl(""), false);
    });
});


describe("splitTrim", () => {
    it("splits on newlines and trims/filters empty lines by default", () => {
        const result = splitTrim("\n  a  \n\n  b  \n");
        assert.deepEqual(result, ["a", "b"]);
    });

    it("accepts a custom separator", () => {
        assert.deepEqual(splitTrim("a, b,  ,c", ","), ["a", "b", "c"]);
    });

    it("splits on a lone carriage return and returns an empty array for nullish input", () => {
        assert.deepEqual(splitTrim("a\rb\r\nc\nd"), ["a", "b", "c", "d"]);
        assert.deepEqual(splitTrim(null), []);
    });
});


describe("isBlank", () => {
    it("treats numeric zero as empty", () => {
        assert.equal(isBlank(0), true);
        assert.equal(isBlank(1), false);
    });

    it("delegates to es-toolkit isEmpty for non-numbers", () => {
        assert.equal(isBlank(""), true);
        assert.equal(isBlank([]), true);
        assert.equal(isBlank({}), true);
        assert.equal(isBlank("x"), false);
        assert.equal(isBlank([1]), false);
    });

    it("treats BigInt like a number and functions, symbols, dates and errors as present", () => {
        assert.equal(isBlank(0n), true);
        assert.equal(isBlank(5n), false);
        assert.equal(isBlank(() => {}), false);
        assert.equal(isBlank(Symbol("s")), false);
        assert.equal(isBlank(new Date()), false);
        assert.equal(isBlank(new Error("x")), false);
    });
});


describe("titleCase", () => {
    it("titleCase upper-cases each word with the given separator", () => {
        assert.equal(titleCase("hello world"), "Hello World");
        assert.equal(titleCase("a-b-c", {separator: "-"}), "A-B-C");
    });

    it("leaves the rest of each word untouched", () => {
        assert.equal(titleCase("HELLO wORLD"), "HELLO WORLD");
    });

    it("applies locale-aware casing when a locale is given", () => {
        assert.equal(titleCase("ışık istanbul", {locale: "tr"}), "Işık İstanbul");
        assert.equal(titleCase("ışık istanbul", {locale: "en"}), "Işık Istanbul");
        assert.equal(titleCase("izmir-istanbul", {separator: "-", locale: "tr"}), "İzmir-İstanbul");
    });

    it("returns an empty string for nullish input", () => {
        assert.equal(titleCase(null), "");
        assert.equal(titleCase(undefined, {locale: "tr"}), "");
    });
});


describe("isInt32", () => {
    it("validates the int32 range", () => {
        assert.equal(isInt32(0), true);
        assert.equal(isInt32(CONSTANTS.INT32_MAX), true);
        assert.equal(isInt32(CONSTANTS.INT32_MIN), true);
        assert.equal(isInt32(CONSTANTS.INT32_MAX + 1), false);
        assert.equal(isInt32(1.5), false);
        assert.equal(isInt32("5"), false);
    });
});


describe("isPositiveNumber", () => {
    it("accepts positive finite numbers", () => {
        assert.equal(isPositiveNumber(1), true);
        assert.equal(isPositiveNumber(0.0001), true);
        assert.equal(isPositiveNumber(Number.MAX_SAFE_INTEGER), true);
    });

    it("rejects zero, negatives, NaN, Infinity, strings and nullish values", () => {
        assert.equal(isPositiveNumber(0), false);
        assert.equal(isPositiveNumber(-1), false);
        assert.equal(isPositiveNumber(NaN), false);
        assert.equal(isPositiveNumber(Infinity), false);
        assert.equal(isPositiveNumber("5"), false);
        assert.equal(isPositiveNumber(null), false);
        assert.equal(isPositiveNumber(undefined), false);
    });
});


describe("coerceObjectNumbers / coerceObjectIntegers / coerceObjectStrings", () => {
    it("coerceObjectNumbers converts strict numeric strings to numbers in place", () => {
        const obj = {a: "1.5", b: "2", c: "x", d: "1_000", e: 3, f: "002", g: "1,000", h: "12abc", i: "0xFF"};
        const result = coerceObjectNumbers(obj);
        assert.strictEqual(result, obj);
        assert.equal(obj.a, 1.5);
        assert.equal(obj.b, 2);
        assert.equal(obj.c, "x");
        assert.equal(obj.d, "1_000");
        assert.equal(obj.e, 3);
        assert.equal(obj.f, 2);
        assert.equal(obj.g, "1,000");
        assert.equal(obj.h, "12abc");
        assert.equal(obj.i, "0xFF");
    });

    it("coerceObjectIntegers only converts whole integer strings (zero-padded allowed)", () => {
        const obj = {a: "5", b: "1.5", c: "x", d: "002", e: "-7", f: "12abc"};
        coerceObjectIntegers(obj);
        assert.equal(obj.a, 5);
        assert.equal(obj.b, "1.5");
        assert.equal(obj.c, "x");
        assert.equal(obj.d, 2);
        assert.equal(obj.e, -7);
        assert.equal(obj.f, "12abc");
    });

    it("coerces nested plain objects and arrays but leaves other objects as leaves", () => {
        const createdAt = new Date(0);
        const obj = {a: "1", nested: {b: "2.5", list: ["3", "x", {c: "-4"}]}, createdAt};
        coerceObjectNumbers(obj);
        assert.deepEqual(obj, {a: 1, nested: {b: 2.5, list: [3, "x", {c: -4}]}, createdAt});
        assert.strictEqual(obj.createdAt, createdAt);
        assert.deepEqual(coerceObjectIntegers({list: ["7", "7.5"]}), {list: [7, "7.5"]});
    });

    it("coerceObjectStrings converts every leaf with castString and mutates the input", () => {
        const obj = {a: 1, b: {c: true, d: null, e: undefined, list: [2, "x"]}};
        const result = coerceObjectStrings(obj);
        assert.strictEqual(result, obj);
        assert.deepEqual(obj, {a: "1", b: {c: "true", d: "", e: "", list: ["2", "x"]}});
    });

    it("stops at circular references", () => {
        const obj: {a: string; self?: unknown} = {a: "1"};
        obj.self = obj;
        coerceObjectNumbers(obj);
        assert.equal(obj.a, 1);
        assert.strictEqual(obj.self, obj);
    });

    it("leaves unchanged values alone and rejects non-object input", () => {
        assert.deepEqual(coerceObjectStrings(Object.freeze({a: "x"})), {a: "x"});
        assert.throws(() => coerceObjectNumbers(null as never), TypeError);
        assert.throws(() => coerceObjectNumbers("1" as never), TypeError);
    });

    it("keeps integers beyond the safe range and non-finite numbers as strings", () => {
        const bigId = "9007199254740993";
        assert.deepEqual(coerceObjectNumbers({id: bigId, huge: "1e999", safe: "42"}), {id: bigId, huge: "1e999", safe: 42});
        assert.deepEqual(coerceObjectIntegers({id: bigId, safe: "-7"}), {id: bigId, safe: -7});
    });
});


describe("getChangedValues", () => {
    it("keeps additions and edits, omits deletions and returns changed arrays in full", () => {
        const original = {user: {name: "Ali", age: 20}, roles: [1, 2], removed: true};
        const updated = {user: {name: "Ali", age: 21}, roles: [1, 3], active: false};
        const changes: ChangedValues<typeof updated> = getChangedValues(original, updated);
        const changedAge: number | undefined = changes.user?.age;
        const changedRoles: number[] | undefined = changes.roles;
        assert.equal(changedAge, 21);
        assert.deepEqual(changedRoles, [1, 3]);
        assert.deepEqual(changes, {user: {age: 21}, roles: [1, 3], active: false});
    });

    it("omits equal arrays and nested objects with only removals", () => {
        const original = {tags: ["a"], user: {age: 20, removed: true}};
        assert.deepEqual(getChangedValues(original, {tags: ["a"], user: {age: 20}}), {});
    });

    it("keeps new undefined fields and treats prototype names as own fields", () => {
        const updated = {added: undefined, ["__proto__"]: {active: true}};
        const changes = getChangedValues({}, updated);
        assert.deepEqual(changes, updated);
        assert.equal(Object.getPrototypeOf(changes), Object.prototype);
    });

    it("treats a newly enumerable field as an addition without reading the hidden original", () => {
        const original = Object.defineProperty({}, "title", {
            get() {
                throw new Error("hidden field");
            }
        });
        assert.deepEqual(getChangedValues(original, {title: "Visible"}), {title: "Visible"});
    });

    it("rejects arrays at the root instead of returning an object with numeric keys", () => {
        assert.throws(() => getChangedValues({}, [] as never), TypeError);
        assert.throws(() => getChangedValues([] as never, {}), TypeError);
    });

    it("preserves dates as complete values when their timestamps change", () => {
        const changes = getChangedValues({createdAt: new Date(0)}, {createdAt: new Date(1000)});
        const changedDate: Date | undefined = changes.createdAt;
        assert.equal(changedDate?.getTime(), 1000);
    });
});

describe("findNodeByKey", () => {
    it("returns the nearest node containing the given key", () => {
        const tree = {a: {b: {c: 1, target: "x"}}};
        assert.deepEqual(findNodeByKey(tree, "target"), {c: 1, target: "x"});
    });

    it("matches by key and expectedValue when provided", () => {
        const tree = {a: {flag: false}, b: {flag: true}};
        assert.deepEqual(findNodeByKey(tree, "flag", true), {flag: true});
    });

    it("matches falsy and null expected values", () => {
        assert.deepEqual(findNodeByKey({a: {flag: true}, b: {flag: false}}, "flag", false), {flag: false});
        assert.deepEqual(findNodeByKey({a: {count: 3}, b: {count: 0}}, "count", 0), {count: 0});
        assert.deepEqual(findNodeByKey({a: {id: 1}, b: {id: null}}, "id", null), {id: null});
    });

    it("returns null when nothing matches", () => {
        assert.equal(findNodeByKey({a: 1}, "missing"), null);
    });

    it("stops at circular references", () => {
        const tree: {a: {back?: unknown}} = {a: {}};
        tree.a.back = tree;
        assert.equal(findNodeByKey(tree, "missing"), null);
    });

    it("compares expectedValue with Object.is, so NaN matches NaN", () => {
        const tree = {a: {score: NaN}};
        assert.strictEqual(findNodeByKey(tree, "score", NaN), tree.a);
        assert.equal(findNodeByKey({a: {zero: 0}}, "zero", -0), null);
    });
});


describe("waitForProperty", () => {
    it("resolves once the property appears", async () => {
        const obj: {done?: boolean} = {};
        setTimeout(() => {obj.done = true;}, 30);
        await waitForProperty(obj, "done", 500, 10);
    });

    it("rejects on timeout", async () => {
        await assert.rejects(waitForProperty({}, "never", 50, 10), /did not appear/);
    });

    it("rejects a timeoutMs that is not a positive number instead of polling forever", async () => {
        await assert.rejects(waitForProperty({}, "never", undefined as never, 10), RangeError);
        await assert.rejects(waitForProperty({}, "never", NaN, 10), RangeError);
    });
});


describe("shuffleObject", () => {
    it("shuffleObject preserves keys and values", () => {
        const input = {a: 1, b: 2, c: 3, d: 4};
        const shuffled = shuffleObject(input);
        assert.deepEqual(Object.keys(shuffled).sort(), ["a", "b", "c", "d"]);
        assert.deepEqual(Object.values(shuffled).sort(), [1, 2, 3, 4]);
    });
});


describe("deepFreeze", () => {
    it("returns primitives and nullish values untouched", () => {
        assert.equal(deepFreeze(1), 1);
        assert.equal(deepFreeze("a"), "a");
        assert.equal(deepFreeze(null), null);
        assert.equal(deepFreeze(undefined), undefined);
    });

    it("freezes nested objects and arrays, returning the same reference", () => {
        const input = {a: {b: {c: 1}}, list: [{d: 2}, [3]]};
        const result = deepFreeze(input);
        assert.strictEqual(result, input);
        assert.ok(Object.isFrozen(input));
        assert.ok(Object.isFrozen(input.a.b));
        assert.ok(Object.isFrozen(input.list));
        assert.ok(Object.isFrozen(input.list[0]));
        assert.ok(Object.isFrozen(input.list[1]));
        assert.throws(() => {
            input.a.b.c = 2;
        }, TypeError);
        assert.throws(() => input.list.push(4 as never), TypeError);
    });

    it("freezes symbol keys, non-enumerable keys and class instances", () => {
        const key = Symbol("nested");
        class Holder {
            declare inner: {x: number};
            constructor() {
                this.inner = {x: 1};
            }
        }

        const input: {[key]: {y: number}; instance: Holder; hidden?: unknown} = {[key]: {y: 1}, instance: new Holder()};
        Object.defineProperty(input, "hidden", {value: {z: 1}, enumerable: false, writable: true});
        deepFreeze(input);
        assert.ok(Object.isFrozen(input[key]));
        assert.ok(Object.isFrozen(input.hidden));
        assert.ok(Object.isFrozen(input.instance.inner));
    });

    it("handles cycles without recursing forever", () => {
        const input: {name: string; self?: unknown; child?: unknown} = {name: "root"};
        input.self = input;
        input.child = {parent: input};
        deepFreeze(input);
        assert.ok(Object.isFrozen(input));
        assert.ok(Object.isFrozen(input.child));
    });

    it("descends into an already frozen container", () => {
        const child = {a: 1};
        const input = Object.freeze({child});
        deepFreeze(input);
        assert.ok(Object.isFrozen(child));
    });

    it("does not invoke getters", () => {
        let calls = 0;
        const input = {
            get lazy() {
                calls++;
                return {a: 1};
            }
        };
        deepFreeze(input);
        assert.equal(calls, 0);
        assert.ok(Object.isFrozen(input));
    });

    it("freezes Map contents and blocks its mutators", () => {
        const value = {a: 1};
        const key = {k: 1};
        const map = new Map([[key, value]]);
        deepFreeze(map);
        assert.ok(Object.isFrozen(map));
        assert.ok(Object.isFrozen(key));
        assert.ok(Object.isFrozen(value));
        assert.throws(() => map.set("b" as never, 2 as never), TypeError);
        assert.throws(() => map.delete(key), TypeError);
        assert.throws(() => map.clear(), TypeError);
        assert.equal(map.get(key), value);
    });

    it("freezes Set contents and blocks its mutators", () => {
        const item = {a: 1};
        const set = new Set([item]);
        deepFreeze(set);
        assert.ok(Object.isFrozen(item));
        assert.throws(() => set.add(2 as never), TypeError);
        assert.throws(() => set.delete(item), TypeError);
        assert.throws(() => set.clear(), TypeError);
        assert.ok(set.has(item));
    });

    it("blocks WeakMap and WeakSet mutators", () => {
        const weakMap = new WeakMap();
        const weakSet = new WeakSet();
        deepFreeze({weakMap, weakSet});
        assert.throws(() => weakMap.set({}, 1), TypeError);
        assert.throws(() => weakSet.add({}), TypeError);
    });

    it("blocks Date setters while keeping readers usable", () => {
        const date = new Date(0);
        deepFreeze(date);
        assert.ok(Object.isFrozen(date));
        assert.throws(() => date.setTime(1000), TypeError);
        assert.throws(() => date.setFullYear(2000), TypeError);
        assert.equal(date.getTime(), 0);
    });

    it("seals RegExp so global patterns keep working", () => {
        const pattern: RegExp & {extra?: number} = /a/g;
        deepFreeze({pattern});
        assert.equal(Object.isSealed(pattern), true);
        assert.equal(pattern.test("aa"), true);
        assert.equal(pattern.test("aa"), true);
        assert.throws(() => {
            pattern.extra = 1;
        }, TypeError);
    });

    it("leaves typed arrays and DataView untouched", () => {
        const typed = new Uint8Array([1, 2]);
        const view = new DataView(new ArrayBuffer(2));
        deepFreeze({typed, view});
        assert.equal(Object.isFrozen(typed), false);
        assert.equal(Object.isFrozen(view), false);
        typed[0] = 9;
        assert.equal(typed[0], 9);
    });

    it("freezes functions without touching their prototype", () => {
        class Klass {
            declare added: () => number;
        }

        const fn = () => 1;
        fn.meta = {a: 1};
        deepFreeze({fn, Klass});
        assert.ok(Object.isFrozen(fn));
        assert.ok(Object.isFrozen(fn.meta));
        assert.ok(Object.isFrozen(Klass));
        assert.equal(Object.isFrozen(Klass.prototype), false);
        Klass.prototype.added = () => 2;
        assert.equal(new Klass().added(), 2);
    });
});


describe("unwrapDefault", () => {
    it("returns primitives and nullish values untouched", () => {
        assert.equal(unwrapDefault(1), 1);
        assert.equal(unwrapDefault("a"), "a");
        assert.equal(unwrapDefault(null), null);
        assert.equal(unwrapDefault(undefined), undefined);
    });

    it("returns an object that has no default as-is", () => {
        const input = {a: 1};
        assert.strictEqual(unwrapDefault(input), input);
    });

    it("leaves a plain object with a default property untouched", () => {
        const palette = {default: "blue", dark: "black"};
        assert.strictEqual(unwrapDefault(palette), palette);
    });

    it("peels a single and a nested __esModule default", () => {
        const inner = {a: 1};
        assert.strictEqual(unwrapDefault({__esModule: true, default: inner}), inner);
        assert.strictEqual(unwrapDefault({__esModule: true, default: {__esModule: true, default: inner}}), inner);
        assert.deepEqual(unwrapDefault({__esModule: true, default: {default: inner}}), {default: inner});
    });

    it("unwraps a real module namespace", async () => {
        const pathNamespace = await import("node:path");
        assert.strictEqual(unwrapDefault(pathNamespace), pathNamespace.default);
    });

    it("stops at a non-object default and unwraps a function export", () => {
        const fn = () => 1;
        assert.equal(unwrapDefault({__esModule: true, default: 42}), 42);
        assert.equal(unwrapDefault({__esModule: true, default: null}), null);
        assert.strictEqual(unwrapDefault({__esModule: true, default: fn}), fn);
    });

    it("stops on a circular default chain instead of looping forever", () => {
        const a: {__esModule: boolean; default?: unknown} = {__esModule: true}, b: {__esModule: boolean; default?: unknown} = {__esModule: true};
        a.default = b;
        b.default = a;
        assert.strictEqual(unwrapDefault(a), a);
    });
});


describe("castString", () => {
    it("returns empty string for null and undefined", () => {
        assert.equal(castString(null), "");
        assert.equal(castString(undefined), "");
    });

    it("returns strings unchanged", () => {
        assert.equal(castString("hi"), "hi");
        assert.equal(castString(""), "");
    });

    it("converts numbers, booleans and bigint via String()", () => {
        assert.equal(castString(0), "0");
        assert.equal(castString(123), "123");
        assert.equal(castString(-5), "-5");
        assert.equal(castString(3.14), "3.14");
        assert.equal(castString(false), "false");
        assert.equal(castString(true), "true");
        assert.equal(castString(10n), "10");
    });

    it("JSON-stringifies objects and arrays, keeping empties", () => {
        assert.equal(castString({a: 1}), '{"a":1}');
        assert.equal(castString({}), "{}");
        assert.equal(castString([1, 2]), "[1,2]");
        assert.equal(castString([]), "[]");
    });

    it("falls back to {} when JSON.stringify throws", () => {
        const circular: {self?: unknown} = {};
        circular.self = circular;
        assert.equal(castString(circular), "{}");
    });

    it("unquotes objects whose JSON form is a string, such as Date and URL", () => {
        assert.equal(castString(new Date(0)), "1970-01-01T00:00:00.000Z");
        assert.equal(castString(new URL("https://example.com/a")), "https://example.com/a");
        assert.equal(castString(new Date(NaN)), "");
    });

    it("keeps the contents of Map, Set and BigInt values", () => {
        assert.equal(castString(new Map([["a", 1]])), '{"a":1}');
        assert.equal(castString(new Set([1, 2])), "[1,2]");
        assert.equal(castString({a: 1n, nested: new Map([["b", new Set(["c"])]])}), '{"a":"1","nested":{"b":["c"]}}');
    });

    it("converts errors and regular expressions with String()", () => {
        assert.equal(castString(new TypeError("bad input")), "TypeError: bad input");
        assert.equal(castString(/a+b/gi), "/a+b/gi");
    });
});


describe("limitString", () => {
    it("returns the string untouched when below the limit", () => {
        assert.equal(limitString("short", 10), "short");
    });

    it("truncates and appends the omission marker", () => {
        assert.equal(limitString("abcdefghijk", 8), "abcde...");
        assert.equal(limitString("abcdefghijk", 8, {omission: "!"}), "abcdefg!");
    });

    it("never exceeds the limit when it is shorter than the omission", () => {
        assert.equal(limitString("abcdefgh", 2), "...");
    });

    it("returns an empty string for nullish input", () => {
        assert.equal(limitString(null, 5), "");
        assert.equal(limitString(undefined, 5), "");
        assert.equal(limitString(null, 5, {position: "middle"}), "");
    });

    it("cuts the middle and splits the kept characters between both ends", () => {
        assert.equal(limitString("abcdefghij", 7, {omission: "…", position: "middle"}), "abc…hij");
        assert.equal(limitString("abcdefghij", 7, {position: "middle"}), "ab...ij");
    });

    it("gives the extra kept character to the start when the split is uneven", () => {
        assert.equal(limitString("abcdefghij", 6, {position: "middle"}), "ab...j");
    });

    it("cuts the start and keeps the end", () => {
        assert.equal(limitString("abcdefghij", 7, {position: "start"}), "...ghij");
    });

    it("keeps a string that fits whole at every position", () => {
        assert.equal(limitString("short", 10, {position: "middle"}), "short");
        assert.equal(limitString("short", 10, {position: "start"}), "short");
    });

    it("returns the omission alone at every position when the limit is below it", () => {
        assert.equal(limitString("abcdefgh", 2, {position: "middle"}), "...");
        assert.equal(limitString("abcdefgh", 2, {position: "start"}), "...");
    });

    it("counts an emoji as one character when it cuts the middle", () => {
        assert.equal(limitString("🙂🙂🙂🙂🙂🙂", 5, {omission: "…", position: "middle"}), "🙂🙂…🙂🙂");
    });

    it("treats a NaN or negative limit as zero at every position", () => {
        for (const position of ["start", "middle", "end"] as const) {
            assert.equal(limitString("abcdefgh", NaN, {position}), "...");
            assert.equal(limitString("abcdefgh", -5, {position}), "...");
        }
    });

    it("limits to 35 characters by default", () => {
        assert.equal(limitString("x".repeat(35)), "x".repeat(35));
        assert.equal(limitString("x".repeat(36)), "x".repeat(32) + "...");
    });

    it("keeps a string of exactly the limit whole at every position", () => {
        for (const position of ["start", "middle", "end"] as const) {
            assert.equal(limitString("abcdef", 6, {position}), "abcdef");
        }
    });
});

describe("maskString", () => {
    it("keeps the requested end behind a fixed mask when the string is long enough", () => {
        assert.equal(maskString("mehmet", 0, 3), "***met");
    });

    it("keeps at most half of the string by default", () => {
        assert.equal(maskString("arif", 0, 3), "***if");
        assert.equal(maskString("ali", 0, 3), "***i");
        assert.equal(maskString("a", 0, 3), "***");
    });

    it("keeps at most the given keptRatio of the string", () => {
        assert.equal(maskString("1234567890123456", 6, 4, {keptRatio: 1}), "123456***3456");
        assert.equal(maskString("abcdefghij", 0, 4, {keptRatio: 0.2}), "***ij");
    });

    it("keeps the start and the end around the mask", () => {
        assert.equal(maskString("1234567890123456", 4, 4), "1234***3456");
        assert.equal(maskString("abcdefgh", 2), "ab***");
    });

    it("shares the kept half between both ends and gives the extra character to the start", () => {
        assert.equal(maskString("abcdef", 3, 3), "ab***f");
    });

    it("keeps the hidden part's length when maskLength is null", () => {
        assert.equal(maskString("abcdefgh", 0, 3, {maskLength: null}), "*****fgh");
        assert.equal(maskString("a", 0, 3, {maskLength: null}), "*");
    });

    it("uses the given mask character and mask length", () => {
        assert.equal(maskString("4242424242424242", 0, 4, {maskLength: 4, maskCharacter: "•"}), "••••4242");
    });

    it("masks the whole string when nothing is kept", () => {
        assert.equal(maskString("secret"), "***");
    });

    it("returns an empty string for empty or nullish input", () => {
        assert.equal(maskString("", 0, 3), "");
        assert.equal(maskString(null, 0, 3), "");
        assert.equal(maskString(undefined, 0, 3), "");
    });

    it("counts an emoji as one character", () => {
        assert.equal(maskString("🙂🙂🙂🙂", 0, 2), "***🙂🙂");
    });

    it("clamps negative, fractional and out-of-range lengths and ratios", () => {
        assert.equal(maskString("abcdefgh", -2, 2), "***gh");
        assert.equal(maskString("abcdefgh", 2.7, 0), "ab***");
        assert.equal(maskString("abcdefgh", 2, 2, {keptRatio: -1}), "***");
        assert.equal(maskString("abcdefgh", 4, 4, {keptRatio: 5, maskLength: 0}), "abcdefgh");
        assert.equal(maskString("abcdefgh", NaN, NaN), "***");
    });
});


describe("stripHtml", () => {
    it("strips dangerous tags and keeps plain text", () => {
        const sanitized = stripHtml("<b>hello</b><script>alert(1)</script>");
        assert.ok(!sanitized.includes("<script"));
        assert.ok(sanitized.includes("hello"));
    });
});


describe("shuffleString", () => {
    it("returns a string of the same length with the same characters", () => {
        const input = "abcdef";
        const shuffled = shuffleString(input);
        assert.equal(shuffled.length, input.length);
        assert.deepEqual(shuffled.split("").sort(), input.split("").sort());
    });

    it("keeps emoji whole and returns an empty string for nullish input", () => {
        assert.deepEqual(Array.from(shuffleString("🙂🎉👍")).sort(), ["🙂", "🎉", "👍"].sort());
        assert.equal(shuffleString(null), "");
        assert.equal(shuffleString(undefined), "");
    });
});


describe("randomBoolean", () => {
    it("returns a boolean", () => {
        assert.equal(typeof randomBoolean(), "boolean");
    });

    it("produces both values across many samples", () => {
        const seen = new Set();
        for (let i = 0; i < 200 && seen.size < 2; i++) seen.add(randomBoolean());
        assert.equal(seen.size, 2);
    });
});


describe("randomString / randomHex", () => {
    it("randomString respects the requested length and default charset", () => {
        const s = randomString(20);
        assert.equal(s.length, 20);
        assert.match(s, /^[a-z0-9]+$/);
    });

    it("randomString omits numbers when numbers=false", () => {
        const s = randomString(30, {numbers: false});
        assert.match(s, /^[a-z]+$/);
    });

    it("randomString includes uppercase when requested", () => {
        let hasUpper = false;
        for (let i = 0; i < 30 && !hasUpper; i++) {
            if (/[A-Z]/.test(randomString(50, {uppercase: true}))) hasUpper = true;
        }
        assert.ok(hasUpper);
    });

    it("randomString includes numbers by default", () => {
        assert.match(randomString(1000), /[0-9]/);
    });

    it("randomHex returns only hex characters of the requested length", () => {
        const h = randomHex(16);
        assert.equal(h.length, 16);
        assert.match(h, /^[0-9a-f]+$/);
    });
});


describe("randomInteger", () => {
    it("returns an integer in [min, max)", () => {
        for (let i = 0; i < 100; i++) {
            const n = randomInteger(5, 10);
            assert.ok(n >= 5 && n < 10);
            assert.ok(Number.isInteger(n));
        }
    });

    it("treats a single argument as max with min=0", () => {
        for (let i = 0; i < 50; i++) {
            const n = randomInteger(5);
            assert.ok(n >= 0 && n < 5);
        }
    });

    it("throws on invalid input", () => {
        assert.throws(() => randomInteger("a" as never, 10), TypeError);
        assert.throws(() => randomInteger(5, 5), RangeError);
    });

    it("rejects NaN, Infinity and fractional bounds like crypto.randomInt", () => {
        assert.throws(() => randomInteger(NaN, 5), TypeError);
        assert.throws(() => randomInteger(0, Infinity), TypeError);
        assert.throws(() => randomInteger(1.5, 4.7), TypeError);
    });
});


describe("randomFloat", () => {
    it("returns a fractional number in [min, max) and treats one argument as max", () => {
        const floatValues = new Set();
        for (let i = 0; i < 100; i++) {
            const floatValue = randomFloat(1.5, 2.5);
            assert.ok(floatValue >= 1.5 && floatValue < 2.5);
            floatValues.add(floatValue);
            const singleBoundValue = randomFloat(3);
            assert.ok(singleBoundValue >= 0 && singleBoundValue < 3);
        }
        assert.ok(floatValues.size > 90);
    });

    it("rejects bounds that are not finite numbers or are not increasing", () => {
        assert.throws(() => randomFloat("1" as never, 2), TypeError);
        assert.throws(() => randomFloat(NaN), TypeError);
        assert.throws(() => randomFloat(2, 2), RangeError);
    });
});


describe("randomUuid", () => {
    it("returns a v4-ish UUID with dashes by default", () => {
        const id = randomUuid();
        assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it("removes dashes when useDashes=false", () => {
        const id = randomUuid({useDashes: false});
        assert.equal(id.length, 32);
        assert.match(id, /^[0-9a-f]{32}$/);
    });
});


describe("randomWeighted", () => {
    it("can return every key in an equally weighted dict", () => {
        const dict = {a: 1, b: 1, c: 1};
        const seen = new Set();
        for (let i = 0; i < 200 && seen.size < 3; i++) seen.add(randomWeighted(dict));
        assert.equal(seen.size, 3);
    });

    it("picks fractional weights in proportion and rejects a total that is not positive and finite", () => {
        const pickCounts = {a: 0, b: 0};
        for (let i = 0; i < 2000; i++) pickCounts[randomWeighted({a: 0.3, b: 0.7}) as "a" | "b"]++;
        assert.ok(pickCounts.a > 400 && pickCounts.a < 800);
        assert.throws(() => randomWeighted({a: 0, b: 0}), RangeError);
        assert.throws(() => randomWeighted({a: Infinity}), RangeError);
        assert.throws(() => randomWeighted({a: "1" as never}), RangeError);
    });
});


describe("randomElement", () => {
    it("returns an array element", () => {
        const arr = [10, 20, 30];
        for (let i = 0; i < 20; i++) {
            assert.ok(arr.includes(randomElement(arr) as number));
        }
    });

    it("returns a value when given an object", () => {
        const obj = {a: 1, b: 2, c: 3};
        for (let i = 0; i < 20; i++) {
            assert.ok([1, 2, 3].includes(randomElement(obj) as number));
        }
    });

    it("returns undefined for empty/missing input", () => {
        assert.equal(randomElement([]), undefined);
        assert.equal(randomElement({}), undefined);
        assert.equal(randomElement(null), undefined);
        assert.equal(randomElement(undefined), undefined);
    });
});


describe("mulberry32", () => {
    it("returns a deterministic PRNG seeded by int", () => {
        const a = mulberry32(42);
        const b = mulberry32(42);
        const c = mulberry32(99);
        assert.equal(a(), b());
        assert.equal(a(), b());
        assert.notEqual(mulberry32(42)(), c());
    });

    it("accepts a string seed", () => {
        assert.equal(mulberry32("abc")(), mulberry32("abc")());
        assert.notEqual(mulberry32("abc")(), mulberry32("xyz")());
    });

    it("returns floats in [0, 1)", () => {
        const rng = mulberry32("test");
        for (let i = 0; i < 50; i++) {
            const v = rng();
            assert.ok(v >= 0 && v < 1);
        }
    });

    it("matches the reference Mulberry32 output", () => {
        const rng = mulberry32(12345);
        assert.equal(rng() * 4294967296, 4207900869);
        assert.equal(rng() * 4294967296, 1317490944);
    });

    it("seeds a string with its FNV-1a hash and truncates a fractional seed", () => {
        assert.equal(mulberry32("abc")(), mulberry32(0x1a47e90b)());
        assert.equal(mulberry32(42.9)(), mulberry32(42)());
    });
});


describe("hexFromSeed", () => {
    it("returns deterministic hex of requested length", () => {
        assert.equal(hexFromSeed("abc", 8), hexFromSeed("abc", 8));
        assert.equal(hexFromSeed("abc", 8).length, 8);
        assert.match(hexFromSeed("abc", 8), /^[0-9a-f]+$/);
    });

    it("respects the length parameter", () => {
        assert.equal(hexFromSeed("abc", 16).length, 16);
        assert.equal(hexFromSeed("abc", 32).length, 32);
        assert.equal(hexFromSeed("abc", 1).length, 1);
    });

    it("produces different output for different seeds", () => {
        assert.notEqual(hexFromSeed("a", 8), hexFromSeed("b", 8));
        assert.notEqual(hexFromSeed({a: 1}, 8), hexFromSeed({b: 2}, 8));
    });

    it("rejects a length that is not a non-negative safe integer", () => {
        for (const length of [2.5, -1, NaN, undefined, "8"]) {
            assert.throws(() => hexFromSeed("a", length as never), RangeError);
            assert.throws(() => randomHex(length as never), RangeError);
            assert.throws(() => randomString(length as never), RangeError);
        }
        assert.equal(randomHex(0), "");
    });
});


describe("fnv1a", () => {
    it("matches the published FNV-1a 32-bit vectors", () => {
        assert.equal(fnv1a(""), "811c9dc5");
        assert.equal(fnv1a("a"), "e40c292c");
        assert.equal(fnv1a("foobar"), "bf9cf968");
    });

    it("hashes UTF-8 bytes rather than UTF-16 code units", () => {
        assert.equal(fnv1a("ğ"), (1888488164).toString(16).padStart(8, "0"));
        assert.equal(fnv1a("\u{1D11E}"), (997838904).toString(16).padStart(8, "0"));
    });

    it("always returns 8 hex characters", () => {
        for (const text of ["", "x", "melperjs", "çğıöşü"]) {
            assert.match(fnv1a(text), /^[0-9a-f]{8}$/);
        }
    });

    it("is deterministic and separates near-identical inputs", () => {
        assert.equal(fnv1a("melperjs"), fnv1a("melperjs"));
        assert.notEqual(fnv1a("melperjs"), fnv1a("melperjt"));
    });

    it("routes non-string input through castString", () => {
        assert.equal(fnv1a(123), fnv1a("123"));
        assert.equal(fnv1a(null), fnv1a(""));
        assert.equal(fnv1a({a: 1}), fnv1a('{"a":1}'));
    });
});


describe("cookiesFromResponse / cookiesToHeader / cookiesFromHeader", () => {
    it("cookiesFromResponse parses set-cookie headers into a flat name/value map", () => {
        const res = {headers: {"set-cookie": ["a=1; Path=/", "b=2; Path=/"]}};
        assert.deepEqual({...cookiesFromResponse(res)}, {a: "1", b: "2"});
    });

    it("cookiesFromResponse decodes values when decodeValues is true", () => {
        const res = {headers: {"set-cookie": ["a=hello%20world; Path=/"]}};
        assert.deepEqual({...cookiesFromResponse(res)}, {a: "hello%20world"});
        assert.deepEqual({...cookiesFromResponse(res, {decodeValues: true})}, {a: "hello world"});
    });

    it("cookiesFromResponse keeps the last duplicate, as a browser applies Set-Cookie in order", () => {
        const res = {headers: {"set-cookie": ["session=; Max-Age=0", "session=new"]}};
        const responseCookies = cookiesFromResponse(res);
        assert.deepEqual({...responseCookies}, {session: "new"});
        assert.equal(Object.getPrototypeOf(responseCookies), null);
    });

    it("cookiesFromHeader keeps the first duplicate and a __proto__ cookie", () => {
        const headerCookies = cookiesFromHeader("a=1; a=2; __proto__=x");
        assert.equal(headerCookies.a, "1");
        assert.equal(Object.getPrototypeOf(headerCookies), null);
        assert.equal(headerCookies["__proto__"], "x");
    });

    it("cookiesFromResponse logs nothing for malformed cookie attributes", (t) => {
        const consoleWarn = t.mock.method(console, "warn", () => {});
        const consoleError = t.mock.method(console, "error", () => {});
        const res = {headers: {"set-cookie": ["a=1; Expires=Wed, 21 Oct 2026 07:28:00 PST", "b=2; Max-Age=abc"]}};
        assert.deepEqual({...cookiesFromResponse(res)}, {a: "1", b: "2"});
        assert.equal(consoleWarn.mock.callCount(), 0);
        assert.equal(consoleError.mock.callCount(), 0);
    });

    it("cookiesToHeader serializes a map into a cookie header string", () => {
        assert.equal(cookiesToHeader({a: "1", b: "2"}), "a=1; b=2");
    });

    it("cookiesToHeader filters null/undefined values and tolerates empty input", () => {
        assert.equal(cookiesToHeader({a: "1", b: null, c: undefined, d: ""}), "a=1; d=");
        assert.equal(cookiesToHeader(undefined), "");
        assert.equal(cookiesToHeader(null), "");
    });

    it("cookiesToHeader sends back what cookiesFromResponse read, spaces and non-ASCII letters included", () => {
        const res = {headers: {"set-cookie": ["greeting=hello%20world", "city=İstanbul"]}};
        assert.equal(cookiesToHeader(cookiesFromResponse(res, {decodeValues: true})), "greeting=hello world; city=İstanbul");
        assert.equal(cookiesToHeader({session: "abc=123", count: 5}), "session=abc=123; count=5");
    });

    it("cookiesFromHeader parses a cookie header into an object", () => {
        assert.deepEqual({...cookiesFromHeader("a=1; b=2; c=")}, {a: "1", b: "2", c: ""});
    });

    it("cookiesFromHeader returns an empty object for empty input", () => {
        assert.deepEqual({...cookiesFromHeader("")}, {});
        assert.deepEqual({...cookiesFromHeader(null)}, {});
    });

    it("cookiesFromHeader keeps '=' inside values", () => {
        assert.deepEqual({...cookiesFromHeader("token=a=b=c")}, {token: "a=b=c"});
    });

    it("cookiesFromHeader trims the spaces around names and values", () => {
        assert.deepEqual({...cookiesFromHeader("  a = 1 ;b= 2  ")}, {a: "1", b: "2"});
    });
});


describe("isTransientHttpStatus", () => {
    it("flags missing or transient codes", () => {
        assert.equal(isTransientHttpStatus(undefined), true);
        assert.equal(isTransientHttpStatus(null), true);
        assert.equal(isTransientHttpStatus(0), true);
        assert.equal(isTransientHttpStatus(100), true);
        assert.equal(isTransientHttpStatus(402), true);
        assert.equal(isTransientHttpStatus(407), true);
        assert.equal(isTransientHttpStatus(460), true);
        assert.equal(isTransientHttpStatus(469), true);
        assert.equal(isTransientHttpStatus(500), true);
        assert.equal(isTransientHttpStatus(503), true);
    });

    it("treats normal 2xx/3xx/4xx codes as not transient", () => {
        assert.equal(isTransientHttpStatus(200), false);
        assert.equal(isTransientHttpStatus(301), false);
        assert.equal(isTransientHttpStatus(404), false);
        assert.equal(isTransientHttpStatus(470), false);
    });
});


describe("getResponseError", () => {
    it("prefers response.status|data", () => {
        const msg = getResponseError({response: {status: 500, data: "boom"}});
        assert.equal(msg, "500|boom");
    });

    it("falls back to response.data when status is missing", () => {
        assert.equal(getResponseError({response: {data: "only data"}}), "only data");
    });

    it("falls back to message when no response present", () => {
        assert.equal(getResponseError(new Error("plain")), "plain");
    });

    it("respects the limit parameter", () => {
        const long = "x".repeat(200);
        assert.equal(getResponseError(new Error(long), 10).length, 10);
    });

    it("serializes object bodies, trims before cutting and accepts non-Error throwables", () => {
        assert.equal(getResponseError({response: {status: 400, data: {error: "bad"}}}), "400|{\"error\":\"bad\"}");
        assert.equal(getResponseError(new Error("   " + "x".repeat(20)), 10), "xxxxxxx...");
        assert.equal(getResponseError("boom"), "boom");
        assert.equal(getResponseError(null), "");
    });

    it("cuts to 200 characters by default", () => {
        assert.equal(getResponseError(new Error("x".repeat(200))), "x".repeat(200));
        assert.equal(getResponseError(new Error("x".repeat(201))), "x".repeat(197) + "...");
    });
});


const proxyHostCases = [
    {hostLabel: "IPv4", proxyHost: "1.2.3.4", parsedHost: "1.2.3.4"},
    {hostLabel: "domain", proxyHost: "proxy.example.com", parsedHost: "proxy.example.com"},
    {hostLabel: "localhost", proxyHost: "localhost", parsedHost: "localhost"},
    {hostLabel: "IPv6", proxyHost: "[2001:db8::1]", parsedHost: "2001:db8::1"}
];
const proxyFormatCases = [
    {formatLabel: "host:port", buildProxy: (proxyHost: string) => `${proxyHost}:8080`, hasAuth: false},
    {formatLabel: "user:pass@host:port", buildProxy: (proxyHost: string) => `user:pass@${proxyHost}:8080`, hasAuth: true},
    {formatLabel: "host:port:user:pass", buildProxy: (proxyHost: string) => `${proxyHost}:8080:user:pass`, hasAuth: true},
    {formatLabel: "user:pass:host:port", buildProxy: (proxyHost: string) => `user:pass:${proxyHost}:8080`, hasAuth: true}
];
const proxyRangeFormatCases = [
    {formatLabel: "host:portStart:portEnd", buildProxy: (proxyHost: string) => `${proxyHost}:8000:8010`, hasAuth: false},
    {formatLabel: "user:pass@host:portStart:portEnd", buildProxy: (proxyHost: string) => `user:pass@${proxyHost}:8000:8010`, hasAuth: true},
    {formatLabel: "host:portStart:portEnd:user:pass", buildProxy: (proxyHost: string) => `${proxyHost}:8000:8010:user:pass`, hasAuth: true},
    {formatLabel: "user:pass:host:portStart:portEnd", buildProxy: (proxyHost: string) => `user:pass:${proxyHost}:8000:8010`, hasAuth: true}
];
const proxySchemes = ["http", "https", "socks4", "socks5", "socks5h"];

describe("normalizeProxy", () => {
    describe("plain host:port", () => {
        it("formats IP", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080"), "http://1.2.3.4:8080");
        });
        it("formats FQDN", () => {
            assert.equal(normalizeProxy("proxy.example.com:8080"), "http://proxy.example.com:8080");
        });
        it("formats single-label hostname (localhost)", () => {
            assert.equal(normalizeProxy("localhost:8080"), "http://localhost:8080");
        });
        it("trims surrounding whitespace", () => {
            assert.equal(normalizeProxy("  1.2.3.4:8080  "), "http://1.2.3.4:8080");
        });
    });

    describe("scheme prefix", () => {
        it("preserves http://", () => {
            assert.equal(normalizeProxy("http://1.2.3.4:8080"), "http://1.2.3.4:8080");
        });
        it("preserves https://", () => {
            assert.equal(normalizeProxy("https://1.2.3.4:8080"), "https://1.2.3.4:8080");
        });
        it("preserves socks4://", () => {
            assert.equal(normalizeProxy("socks4://1.2.3.4:8080"), "socks4://1.2.3.4:8080");
        });
        it("preserves socks5://", () => {
            assert.equal(normalizeProxy("socks5://1.2.3.4:8080"), "socks5://1.2.3.4:8080");
        });
        it("preserves socks5h://", () => {
            assert.equal(normalizeProxy("socks5h://1.2.3.4:8080"), "socks5h://1.2.3.4:8080");
        });
        it("uses the protocol parameter when no scheme is present", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080", "socks5"), "socks5://1.2.3.4:8080");
        });
        it("scheme in input overrides the protocol parameter", () => {
            assert.equal(normalizeProxy("socks5://1.2.3.4:8080", "https"), "socks5://1.2.3.4:8080");
        });
    });

    describe("auth via @ separator", () => {
        it("handles user:pass@host:port", () => {
            assert.equal(normalizeProxy("user:pass@1.2.3.4:8080"), "http://user:pass@1.2.3.4:8080");
        });
        it("handles scheme://user:pass@host:port", () => {
            assert.equal(normalizeProxy("https://user:pass@1.2.3.4:8080"), "https://user:pass@1.2.3.4:8080");
        });
        it("handles password containing @ (last @ wins)", () => {
            assert.equal(normalizeProxy("user:p@ss@1.2.3.4:8080"), "http://user:p@ss@1.2.3.4:8080");
        });
        it("handles username with provider params (dashes)", () => {
            assert.equal(normalizeProxy("user-session-abc:pass@1.2.3.4:8080"), "http://user-session-abc:pass@1.2.3.4:8080");
        });
    });

    describe("auth via colon separator (4-part)", () => {
        it("reorders host:port:user:pass to user:pass@host:port", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080:user:pass"), "http://user:pass@1.2.3.4:8080");
        });
        it("works with scheme prefix", () => {
            assert.equal(normalizeProxy("socks5://1.2.3.4:8080:user:pass"), "socks5://user:pass@1.2.3.4:8080");
        });
        it("uses the protocol parameter when missing", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080:user:pass", "https"), "https://user:pass@1.2.3.4:8080");
        });
        it("auto-detects user:pass:host:port (auth-first ordering)", () => {
            assert.equal(normalizeProxy("user:pass:1.2.3.4:8080"), "http://user:pass@1.2.3.4:8080");
        });
        it("auto-detects user:pass:host:port with scheme", () => {
            assert.equal(normalizeProxy("socks5://user:pass:1.2.3.4:8080"), "socks5://user:pass@1.2.3.4:8080");
        });
    });

    describe("port range (3-part) host:portStart:portEnd", () => {
        it("picks a random port in range", () => {
            const ports = new Set();
            for (let i = 0; i < 60; i++) {
                const result = normalizeProxy("1.2.3.4:8000:8010") as string;
                const port = parseInt(result.split(":").pop() as string);
                assert.ok(port >= 8000 && port <= 8010, `port ${port} outside [8000, 8010]`);
                ports.add(port);
            }
            assert.ok(ports.size > 1);
        });
    });

    describe("port range with auth (5-part) host:portStart:portEnd:user:pass", () => {
        it("picks a random port and reorders auth", () => {
            const ports = new Set();
            for (let i = 0; i < 60; i++) {
                const result = normalizeProxy("1.2.3.4:8000:8010:user:pass") as string;
                assert.ok(result.startsWith("http://user:pass@1.2.3.4:"));
                const port = parseInt(result.split(":").pop() as string);
                assert.ok(port >= 8000 && port <= 8010, `port ${port} outside [8000, 8010]`);
                ports.add(port);
            }
            assert.ok(ports.size > 1);
        });

        it("auto-detects user:pass:host:portStart:portEnd (auth-first ordering)", () => {
            const ports = new Set();
            for (let i = 0; i < 60; i++) {
                const result = normalizeProxy("user:pass:1.2.3.4:8000:8010") as string;
                assert.ok(result.startsWith("http://user:pass@1.2.3.4:"));
                const port = parseInt(result.split(":").pop() as string);
                assert.ok(port >= 8000 && port <= 8010);
                ports.add(port);
            }
            assert.ok(ports.size > 1);
        });

        it("handles user:pass@host:portStart:portEnd (@-auth with port range)", () => {
            const ports = new Set();
            for (let i = 0; i < 60; i++) {
                const result = normalizeProxy("user:pass@1.2.3.4:8000:8010") as string;
                assert.ok(result.startsWith("http://user:pass@1.2.3.4:"));
                const port = parseInt(result.split(":").pop() as string);
                assert.ok(port >= 8000 && port <= 8010);
                ports.add(port);
            }
            assert.ok(ports.size > 1);
        });
    });

    describe("ambiguous all-digit password (host heuristic)", () => {
        it("4-part: numeric user + dotted host resolves to auth-first", () => {
            assert.equal(normalizeProxy("1234:5678:1.2.3.4:8080"), "http://1234:5678@1.2.3.4:8080");
        });
        it("5-part: numeric user + dotted host resolves to auth-first", () => {
            const result = normalizeProxy("1234:5678:1.2.3.4:9000:9010") as string;
            assert.ok(result.startsWith("http://1234:5678@1.2.3.4:"));
            const port = parseInt(result.split(":").pop() as string);
            assert.ok(port >= 9000 && port <= 9010);
        });
        it("4-part: numeric user + IPv6 host resolves to auth-first", () => {
            assert.equal(normalizeProxy("1234:5678:[2001:db8::1]:8080"), "http://1234:5678@[2001:db8::1]:8080");
        });
        it("4-part: both sides letter-y stays in host-first fallback", () => {
            assert.equal(normalizeProxy("admin:1234:host:8080"), "http://host:8080@admin:1234");
        });
        it("4-part: an IP host resolves to auth-first even when the user has letters", () => {
            assert.equal(normalizeProxy("user:1234:1.2.3.4:8080"), "http://user:1234@1.2.3.4:8080");
            assert.equal(normalizeProxy("user:1234:[2001:db8::1]:8080"), "http://user:1234@[2001:db8::1]:8080");
            assert.equal(normalizeProxy("1.2.3.4:8080:user:1234"), "http://user:1234@1.2.3.4:8080");
        });
        it("5-part: an IP host resolves to auth-first even when the user has letters", (t) => {
            t.mock.method(Math, "random", () => 0);
            assert.equal(normalizeProxy("user:1234:1.2.3.4:8000:8010"), "http://user:1234@1.2.3.4:8000");
            assert.equal(normalizeProxy("user:1234:[2001:db8::1]:8000:8010"), "http://user:1234@[2001:db8::1]:8000");
        });
        it("4-part: only a password within 1-65535 can be taken for a port", () => {
            assert.equal(normalizeProxy("user:0:host:8080"), "http://user:0@host:8080");
            assert.equal(normalizeProxy("user:1:host:8080"), "http://host:8080@user:1");
            assert.equal(normalizeProxy("user:65535:host:8080"), "http://host:8080@user:65535");
            assert.equal(normalizeProxy("user:65536:host:8080"), "http://user:65536@host:8080");
        });
        it("5-part: numeric credentials after a port range stay credentials", (t) => {
            t.mock.method(Math, "random", () => 0);
            assert.equal(normalizeProxy("1.2.3.4:8000:8010:1234:5678"), "http://1234:5678@1.2.3.4:8000");
            assert.equal(normalizeProxy("1.2.3.4:8000:8010:1234:pass"), "http://1234:pass@1.2.3.4:8000");
            assert.equal(normalizeProxy("1.2.3.4:8000:8010:user:5678"), "http://user:5678@1.2.3.4:8000");
        });
        it("5-part: a single-label host is found behind numeric credentials", (t) => {
            t.mock.method(Math, "random", () => 0);
            assert.equal(normalizeProxy("1234:pass:host:8000:8010"), "http://1234:pass@host:8000");
            assert.equal(normalizeProxy("1234:5678:host:8000:8010"), "http://1234:5678@host:8000");
        });
    });

    describe("edge cases (no crash)", () => {
        it("empty string returns empty", () => {
            assert.equal(normalizeProxy(""), null);
        });
        it("whitespace-only returns empty", () => {
            assert.equal(normalizeProxy("   "), null);
        });
        it("single token is preserved as host", () => {
            assert.equal(normalizeProxy("hostonly"), "http://hostonly");
        });
        it("3-part with non-numeric middle is left unchanged", () => {
            assert.equal(normalizeProxy("host:port:tail"), "http://host:port:tail");
        });
        it("3-part with numeric but reversed range (start > end) is left unchanged", () => {
            assert.equal(normalizeProxy("host:9000:8000"), "http://host:9000:8000");
        });
        it("uses the single port of a range whose ends are equal", () => {
            assert.equal(normalizeProxy("1.2.3.4:8000:8000"), "http://1.2.3.4:8000");
        });
        it("returns a port outside 1-65535 and a trailing slash as given", () => {
            assert.equal(normalizeProxy("proxy.example.com:99999"), "http://proxy.example.com:99999");
            assert.equal(normalizeProxy("http://1.2.3.4:8080/"), "http://1.2.3.4:8080/");
        });
    });

    describe("every format with every host kind and scheme", () => {
        for (const {hostLabel, proxyHost} of proxyHostCases) {
            for (const {formatLabel, buildProxy, hasAuth} of proxyFormatCases) {
                it(`${formatLabel} with an ${hostLabel} host`, () => {
                    const expectedAuth = hasAuth ? "user:pass@" : "";
                    assert.equal(normalizeProxy(buildProxy(proxyHost)), `http://${expectedAuth}${proxyHost}:8080`);
                    for (const proxyScheme of proxySchemes) {
                        assert.equal(
                            normalizeProxy(`${proxyScheme}://${buildProxy(proxyHost)}`),
                            `${proxyScheme}://${expectedAuth}${proxyHost}:8080`
                        );
                    }
                });
            }
        }
    });

    describe("every port range format reaches both ends", () => {
        for (const {hostLabel, proxyHost} of proxyHostCases) {
            for (const {formatLabel, buildProxy, hasAuth} of proxyRangeFormatCases) {
                it(`${formatLabel} with an ${hostLabel} host`, (t) => {
                    const expectedAuth = hasAuth ? "user:pass@" : "";
                    t.mock.method(Math, "random", () => 0);
                    assert.equal(normalizeProxy(buildProxy(proxyHost)), `http://${expectedAuth}${proxyHost}:8000`);
                    t.mock.method(Math, "random", () => 0.9999999);
                    assert.equal(normalizeProxy(buildProxy(proxyHost)), `http://${expectedAuth}${proxyHost}:8010`);
                });
            }
        }
    });

    describe("credentials and placeholders", () => {
        it("keeps placeholders and provider parameters in every auth format", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080:user-{SESSION}:pass"), "http://user-{SESSION}:pass@1.2.3.4:8080");
            assert.equal(normalizeProxy("user-{SESSION}:pass:1.2.3.4:8080"), "http://user-{SESSION}:pass@1.2.3.4:8080");
            assert.equal(
                normalizeProxy("user-zone-us-session-{SESSION}:pass@proxy.example.com:8080"),
                "http://user-zone-us-session-{SESSION}:pass@proxy.example.com:8080"
            );
        });

        it("keeps a username without password and a colon inside an @ password", () => {
            assert.equal(normalizeProxy("user@1.2.3.4:8080"), "http://user@1.2.3.4:8080");
            assert.equal(normalizeProxy("user:pa:ss@1.2.3.4:8080"), "http://user:pa:ss@1.2.3.4:8080");
        });

        it("keeps a bracket inside a password", () => {
            assert.equal(normalizeProxy("1.2.3.4:8080:user:pa]ss"), "http://user:pa]ss@1.2.3.4:8080");
            assert.equal(normalizeProxy("1.2.3.4:8080:user:[pass"), "http://user:[pass@1.2.3.4:8080");
        });
    });

    describe("scheme case", () => {
        it("lowercases the scheme from the input and from the protocol parameter", () => {
            assert.equal(normalizeProxy("HTTP://1.2.3.4:8080"), "http://1.2.3.4:8080");
            assert.equal(normalizeProxy("SOCKS5://user:pass@1.2.3.4:1080"), "socks5://user:pass@1.2.3.4:1080");
            assert.equal(normalizeProxy("1.2.3.4:1080", "SOCKS5"), "socks5://1.2.3.4:1080");
        });
    });
});


describe("parseProxy", () => {
    it("decomposes a credentialled proxy into structured fields", () => {
        const obj = parseProxy("socks5://1.2.3.4:8080:user:pass");
        assert.deepEqual(obj, {
            protocol: "socks5",
            host: "1.2.3.4",
            port: 8080,
            auth: {username: "user", password: "pass"}
        });
    });

    it("omits auth when the proxy has no credentials", () => {
        const obj = parseProxy("1.2.3.4:8080") as ParsedProxy;
        assert.equal(obj.protocol, "http");
        assert.equal(obj.host, "1.2.3.4");
        assert.equal(obj.port, 8080);
        assert.equal(obj.auth, undefined);
    });

    describe("every format with every host kind and scheme", () => {
        for (const {hostLabel, proxyHost, parsedHost} of proxyHostCases) {
            for (const {formatLabel, buildProxy, hasAuth} of proxyFormatCases) {
                it(`${formatLabel} with an ${hostLabel} host`, () => {
                    const buildParsedProxy = (protocol: string) => ({
                        protocol,
                        host: parsedHost,
                        port: 8080,
                        ...(hasAuth ? {auth: {username: "user", password: "pass"}} : {})
                    });
                    assert.deepEqual(parseProxy(buildProxy(proxyHost)), buildParsedProxy("http"));
                    assert.deepEqual(parseProxy(buildProxy(proxyHost), "socks5"), buildParsedProxy("socks5"));
                    for (const proxyScheme of proxySchemes) {
                        assert.deepEqual(parseProxy(`${proxyScheme}://${buildProxy(proxyHost)}`), buildParsedProxy(proxyScheme));
                    }
                });
            }
        }
    });

    describe("every port range format reaches both ends", () => {
        for (const {hostLabel, proxyHost, parsedHost} of proxyHostCases) {
            for (const {formatLabel, buildProxy} of proxyRangeFormatCases) {
                it(`${formatLabel} with an ${hostLabel} host`, (t) => {
                    t.mock.method(Math, "random", () => 0);
                    assert.equal((parseProxy(buildProxy(proxyHost)) as ParsedProxy).port, 8000);
                    t.mock.method(Math, "random", () => 0.9999999);
                    assert.equal((parseProxy(buildProxy(proxyHost)) as ParsedProxy).port, 8010);
                    assert.equal((parseProxy(buildProxy(proxyHost)) as ParsedProxy).host, parsedHost);
                });
            }
        }
    });

    it("splits credentials at the last @ and the first colon", () => {
        assert.deepEqual((parseProxy("user:p@ss@1.2.3.4:8080") as ParsedProxy).auth, {username: "user", password: "p@ss"});
        assert.deepEqual((parseProxy("user:pa:ss@1.2.3.4:8080") as ParsedProxy).auth, {username: "user", password: "pa:ss"});
        assert.deepEqual((parseProxy("user@1.2.3.4:8080") as ParsedProxy).auth, {username: "user", password: ""});
        assert.deepEqual((parseProxy("1.2.3.4:8080:user:pa]ss") as ParsedProxy).auth, {username: "user", password: "pa]ss"});
    });

    it("keeps placeholders and provider parameters in the username", () => {
        assert.deepEqual(
            (parseProxy("1.2.3.4:8080:user-zone-us-session-{SESSION}:pass") as ParsedProxy).auth,
            {username: "user-zone-us-session-{SESSION}", password: "pass"}
        );
    });

    it("returns null for empty, whitespace-only and missing input", () => {
        assert.equal(parseProxy(""), null);
        assert.equal(parseProxy("   "), null);
        assert.equal(parseProxy(null), null);
        assert.equal(parseProxy(undefined), null);
    });

    it("lowercases the protocol", () => {
        assert.equal((parseProxy("SOCKS5://1.2.3.4:1080") as ParsedProxy).protocol, "socks5");
    });

    it("prefers the scheme in the input over the protocol parameter", () => {
        assert.equal((parseProxy("https://1.2.3.4:8080", "socks5") as ParsedProxy).protocol, "https");
    });

    it("ignores a trailing slash and omits a missing or non-numeric port, like Node's urlToHttpOptions", () => {
        assert.deepEqual(parseProxy("http://user:pass@1.2.3.4:8080/"), {
            protocol: "http",
            host: "1.2.3.4",
            port: 8080,
            auth: {username: "user", password: "pass"}
        });
        assert.deepEqual(parseProxy("hostonly"), {protocol: "http", host: "hostonly"});
        assert.deepEqual(parseProxy("user:pass@hostonly"), {protocol: "http", host: "hostonly", auth: {username: "user", password: "pass"}});
        assert.deepEqual(parseProxy("proxy.example.com:abc"), {protocol: "http", host: "proxy.example.com"});
    });
});


describe("proxyValue", () => {
    it("returns null on empty input", () => {
        assert.equal(proxyValue(""), null);
        assert.equal(proxyValue(null), null);
    });

    it("auto-fills {SESSION} with a random 8-hex token by default", () => {
        const pool = `
            1.2.3.4:8080:user-{SESSION}:pass
            5.6.7.8:9090:user-{SESSION}:pass
        `;
        const result = proxyValue(pool) as string;
        assert.ok(result.startsWith("http://"));
        assert.ok(!result.includes("{SESSION}"));
        assert.match(result, /user-[0-9a-f]{8}:pass@/);
    });

    it("treats a string SESSION as a seed via hexFromSeed (deterministic)", () => {
        const pool = "1.2.3.4:8080:user-{SESSION}:pass";
        const a = proxyValue(pool, {SESSION: "abc"});
        const b = proxyValue(pool, {SESSION: "abc"});
        const c = proxyValue(pool, {SESSION: "xyz"});
        assert.equal(a, b);
        assert.notEqual(a, c);
        assert.match(a as string, /user-[0-9a-f]{8}:pass@/);
    });

    it("calls a function SESSION on each invocation", () => {
        const pool = "1.2.3.4:8080:user-{SESSION}:pass";
        let counter = 0;
        const result = proxyValue(pool, {SESSION: () => `fixed-${++counter}`});
        assert.match(result as string, /user-fixed-1:pass@/);
    });

    it("non-SESSION string values are used as literals (no hexFromSeed)", () => {
        const pool = "1.2.3.4:8080:user-{ZONE}-{SESSION}:pass";
        const result = proxyValue(pool, {ZONE: "us"});
        assert.match(result as string, /user-us-[0-9a-f]{8}:pass@/);
    });

    it("non-SESSION function values are called normally", () => {
        const pool = "1.2.3.4:8080:user-{MYTOKEN}:pass";
        const result = proxyValue(pool, {MYTOKEN: () => "anything"});
        assert.match(result as string, /user-anything:pass@/);
    });

    it("replaces every occurrence of a placeholder", () => {
        const pool = "1.2.3.4:8080:user-{SESSION}-{ZONE}:pass-{SESSION}-{ZONE}";
        assert.equal(proxyValue(pool, {SESSION: () => "abc", ZONE: "us"}), "http://user-abc-us:pass-abc-us@1.2.3.4:8080");
    });

    it("inserts a value with $ patterns literally", () => {
        const pool = "1.2.3.4:8080:user-{TAG}:pass";
        assert.equal(proxyValue(pool, {TAG: "a$&b$1"}), "http://user-a$&b$1:pass@1.2.3.4:8080");
    });

    it("picks the first and the last line, skipping blank lines and \\r\\n endings", (t) => {
        const pool = "\r\n  1.2.3.4:8080  \r\n\r\n5.6.7.8:9090:user:pass\r\n";
        t.mock.method(Math, "random", () => 0);
        assert.equal(proxyValue(pool), "http://1.2.3.4:8080");
        t.mock.method(Math, "random", () => 0.9999999);
        assert.equal(proxyValue(pool), "http://user:pass@5.6.7.8:9090");
    });

    it("normalizes every format with every host kind", () => {
        for (const {proxyHost} of proxyHostCases) {
            for (const {buildProxy, hasAuth} of proxyFormatCases) {
                const expectedAuth = hasAuth ? "user:pass@" : "";
                assert.equal(proxyValue(buildProxy(proxyHost)), `http://${expectedAuth}${proxyHost}:8080`);
            }
        }
    });

    it("picks a port from a range", (t) => {
        t.mock.method(Math, "random", () => 0);
        assert.equal(proxyValue("user:pass@1.2.3.4:8000:8010"), "http://user:pass@1.2.3.4:8000");
    });

    it("leaves a proxy without placeholders and an unknown placeholder untouched", () => {
        assert.equal(proxyValue("1.2.3.4:8080:user:pass", {ZONE: "us"}), "http://user:pass@1.2.3.4:8080");
        assert.equal(proxyValue("1.2.3.4:8080:user-{ZONE}:pass"), "http://user-{ZONE}:pass@1.2.3.4:8080");
    });

    it("replaces a placeholder in the host", () => {
        assert.equal(proxyValue("{COUNTRY}.proxy.com:8080", {COUNTRY: "de"}), "http://de.proxy.com:8080");
    });

    it("treats 0 and other numbers as SESSION seeds and empty values as missing", () => {
        const pool = "1.2.3.4:8080:user-{SESSION}:pass";
        assert.equal(proxyValue(pool, {SESSION: 0}), `http://user-${hexFromSeed("0", 8)}:pass@1.2.3.4:8080`);
        assert.equal(proxyValue(pool, {SESSION: 123}), `http://user-${hexFromSeed("123", 8)}:pass@1.2.3.4:8080`);
        for (const emptySession of ["", null, false, undefined]) {
            assert.match(proxyValue(pool, {SESSION: emptySession}) as string, /^http:\/\/user-[0-9a-f]{8}:pass@1\.2\.3\.4:8080$/);
        }
    });

    it("calls each replacement function once per call", () => {
        let sessionCallCount = 0;
        let zoneCallCount = 0;
        const pool = "1.2.3.4:8080:user-{SESSION}-{ZONE}:pass-{SESSION}-{ZONE}";
        assert.equal(
            proxyValue(pool, {SESSION: () => ++sessionCallCount, ZONE: () => `z${++zoneCallCount}`}),
            "http://user-1-z1:pass-1-z1@1.2.3.4:8080"
        );
        assert.equal(sessionCallCount, 1);
        assert.equal(zoneCallCount, 1);
    });

    it("throws on an empty list only when throwOnEmpty is on", () => {
        for (const emptyProxy of ["", " \r\n ", null, undefined]) {
            assert.equal(proxyValue(emptyProxy, {}, {throwOnUnfilled: true}), null);
            assert.throws(() => proxyValue(emptyProxy, {}, {throwOnEmpty: true}), {name: "Error", message: "Proxy list is empty"});
        }
        assert.equal(proxyValue("1.2.3.4:8080", {}, {throwOnEmpty: true}), "http://1.2.3.4:8080");
    });

    it("throws on an unfilled placeholder only when throwOnUnfilled is on", () => {
        for (const placeholder of ["{COUNTRY}", "{}", "{a-b}", "{ A }"]) {
            const pool = `1.2.3.4:8080:user-${placeholder}:pass`;
            assert.equal(proxyValue(pool, {}, {throwOnEmpty: true}), `http://user-${placeholder}:pass@1.2.3.4:8080`);
            assert.throws(
                () => proxyValue(pool, {ZONE: "us"}, {throwOnUnfilled: true}),
                {name: "Error", message: `Proxy placeholder ${placeholder} is not filled`}
            );
        }
    });

    it("accepts filled placeholders and the built-in SESSION with throwOnUnfilled on", () => {
        const pool = "1.2.3.4:8080:user-{SESSION}-{COUNTRY}:pass";
        assert.match(
            proxyValue(pool, {COUNTRY: "tr"}, {throwOnUnfilled: true}) as string,
            /^http:\/\/user-[0-9a-f]{8}-tr:pass@1\.2\.3\.4:8080$/
        );
        assert.equal(proxyValue("1.2.3.4:8080", undefined, {throwOnUnfilled: true}), "http://1.2.3.4:8080");
    });
});


describe("MemoryStore", () => {
    it("chains writes, distinguishes stored undefined and deletes only existing keys", () => {
        const cache = new MemoryStore<string, number | undefined>();
        assert.equal(cache.set("a", 1).set("b", undefined), cache);
        assert.equal(cache.size, 2);
        assert.equal(cache.get("a"), 1);
        assert.equal(cache.has("b"), true);
        assert.equal(cache.delete("a"), true);
        assert.equal(cache.delete("a"), false);
        cache.clear();
        assert.equal(cache.size, 0);
        assert.equal(cache.has("b"), false);
    });

    it("updates recency on get and set, but leaves it alone on peek and has", () => {
        const cache = new MemoryStore<string, number>({max: 2});
        cache.set("a", 1).set("b", 2);
        assert.equal(cache.get("a"), 1);
        assert.equal(cache.peek("b"), 2);
        assert.equal(cache.has("b"), true);
        cache.set("c", 3);
        assert.equal(cache.has("b"), false);
        cache.set("a", 4).set("d", 5);
        assert.equal(cache.has("c"), false);
        assert.equal(cache.get("a"), 4);
        assert.equal(cache.size, 2);
    });

    it("rejects invalid capacities", () => {
        for (const max of [0, -1, 1.5, NaN, Infinity]) {
            assert.throws(() => new MemoryStore({max}), RangeError);
        }
    });

    it("expires at the exact deadline even after a read", (context) => {
        let nowMs = 100;
        context.mock.method(Date, "now", () => nowMs);
        const cache = new MemoryStore({ttlMs: 10});
        cache.set("a", 1).set("b", 2).set("c", 3).set("d", 4);
        nowMs = 109;
        assert.equal(cache.get("a"), 1);
        nowMs = 110;
        assert.equal(cache.get("a"), undefined);
        assert.equal(cache.peek("b"), undefined);
        assert.equal(cache.has("c"), false);
        assert.equal(cache.delete("d"), false);
        assert.equal(cache.size, 0);
    });

    it("removes expired entries before evicting a live key and counts only live entries", (context) => {
        let nowMs = 100;
        context.mock.method(Date, "now", () => nowMs);
        const cache = new MemoryStore({max: 2, ttlMs: 10});
        cache.set("a", 1, {ttlMs: 0}).set("b", 2, {ttlMs: 5});
        nowMs = 105;
        cache.set("c", 3);
        assert.equal(cache.has("b"), false);
        assert.equal(cache.get("a"), 1);
        nowMs = 115;
        assert.equal(cache.size, 1);
        assert.equal(cache.get("a"), 1);
    });

    it("samples a dynamic TTL once per write unless the caller supplies one", (context) => {
        let nowMs = 0;
        context.mock.method(Date, "now", () => nowMs);
        let ttlMs = 10;
        const readTtl = context.mock.fn(() => ttlMs);
        const cache = new MemoryStore({ttlMs: readTtl});
        cache.set("a", 1);
        ttlMs = 20;
        cache.set("b", 2).set("c", 3, {ttlMs: 5});
        nowMs = 5;
        assert.equal(cache.has("c"), false);
        assert.equal(cache.get("a"), 1);
        nowMs = 10;
        assert.equal(cache.has("a"), false);
        assert.equal(cache.has("b"), true);
        assert.equal(readTtl.mock.callCount(), 2);
    });

    it("checks all TTL sources before replacing a live entry", () => {
        for (const ttlMs of [-1, 1.5, NaN, Infinity]) {
            assert.throws(() => new MemoryStore({ttlMs}), RangeError);
            const cache = new MemoryStore({ttlMs: () => ttlMs});
            cache.set("a", 1, {ttlMs: 0});
            assert.throws(() => cache.set("a", 2), RangeError);
            assert.throws(() => cache.set("a", 2, {ttlMs}), RangeError);
            assert.equal(cache.get("a"), 1);
        }
    });
});
