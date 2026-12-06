export function findNodeByKey(node, key, expectedValue = undefined) {
    const visitedNodes = new WeakSet();
    const searchNode = (currentNode) => {
        if (!currentNode || typeof currentNode !== "object" || visitedNodes.has(currentNode)) return null;
        visitedNodes.add(currentNode);
        if (Object.hasOwn(currentNode, key) && (expectedValue === undefined || Object.is(currentNode[key], expectedValue))) {
            return currentNode;
        }
        for (const childNode of Object.values(currentNode)) {
            const childMatch = searchNode(childNode);
            if (childMatch) return childMatch;
        }
        return null;
    };
    return searchNode(node);
}
