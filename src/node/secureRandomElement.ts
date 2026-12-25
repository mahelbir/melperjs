import {isBlank} from "../general/isBlank.ts";
import {secureRandomInteger} from "./secureRandomInteger.ts";

type CollectionElement<Collection> = Collection extends readonly (infer Element)[] ? Element : [keyof Collection] extends [never] ? unknown : Collection[keyof Collection];

export function secureRandomElement<Collection extends object>(collection: Collection | null | undefined): CollectionElement<Collection> | undefined {
    if (isBlank(collection)) return undefined;
    const collectionValues: CollectionElement<Collection>[] = Array.isArray(collection) ? collection : Object.values(collection as Collection);
    if (collectionValues.length === 0) return undefined;
    return collectionValues[secureRandomInteger(0, collectionValues.length)];
}
