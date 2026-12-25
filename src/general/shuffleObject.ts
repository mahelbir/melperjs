import {shuffle} from "es-toolkit/array";

export function shuffleObject<Shuffled extends object>(object: Shuffled): Shuffled {
    return Object.fromEntries(shuffle(Object.entries(object))) as Shuffled;
}
