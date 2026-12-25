import {sample} from "es-toolkit/array";
import {isBlank} from "./isBlank.ts";

type CollectionElement<Collection> = Collection extends readonly (infer Element)[] ? Element : [keyof Collection] extends [never] ? unknown : Collection[keyof Collection];

export function randomElement<Collection extends object>(collection: Collection | null | undefined): CollectionElement<Collection> | undefined {
    if (isBlank(collection)) return undefined;
    const collectionValues: CollectionElement<Collection>[] = Array.isArray(collection) ? collection : Object.values(collection as Collection);
    if (collectionValues.length === 0) return undefined;
    return sample(collectionValues);
}
