import {isEqual, isPlainObject} from "es-toolkit/predicate";

type WholeField = Date | RegExp | Function | readonly unknown[] | {readonly [Symbol.toStringTag]: string};
type PlainInput<Input extends object> = Input extends WholeField ? never : Input;
type ChangedField<Field> = Field extends WholeField ? Field : Field extends object ? ChangedValues<Field> : Field;

export type ChangedValues<Updated extends object> = {
    [Field in keyof Updated]?: ChangedField<Updated[Field]>;
};

export function getChangedValues<Original extends object, Updated extends object>(original: PlainInput<Original>, updated: PlainInput<Updated>): ChangedValues<Updated> {
    if (!isPlainObject(original) || !isPlainObject(updated)) {
        throw new TypeError("original and updated must be plain objects");
    }
    const changedEntries: [string, unknown][] = [];
    for (const [fieldName, updatedField] of Object.entries(updated)) {
        if (!Object.prototype.propertyIsEnumerable.call(original, fieldName)) {
            changedEntries.push([fieldName, updatedField]);
            continue;
        }
        const originalField = (original as Record<string, unknown>)[fieldName];
        if (isPlainObject(originalField) && isPlainObject(updatedField)) {
            const nestedChanges = getChangedValues(originalField, updatedField);
            if (Object.keys(nestedChanges).length) changedEntries.push([fieldName, nestedChanges]);
        } else if (!isEqual(originalField, updatedField)) {
            changedEntries.push([fieldName, updatedField]);
        }
    }
    return Object.fromEntries(changedEntries) as ChangedValues<Updated>;
}
