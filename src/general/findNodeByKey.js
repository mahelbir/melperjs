export function findNodeByKey(key, node, pair = null) {
    if (node && typeof node === "object") {
        if (Object.hasOwn(node, key) && (pair === null || node[key] === pair)) {
            return node;
        }
        for (const childKey of Object.keys(node)) {
            const childMatch = findNodeByKey(key, node[childKey], pair);
            if (childMatch) return childMatch;
        }
    }
    return null;
}
