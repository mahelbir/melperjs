export function findNodeByKey(node: object, key: string, expectedValue: unknown = undefined): Record<string, any> | null {
    const visitedNodes = new WeakSet();
    const searchNode = (currentNode: unknown): Record<string, unknown> | null => {
        if (!currentNode || typeof currentNode !== "object" || visitedNodes.has(currentNode)) return null;
        visitedNodes.add(currentNode);
        if (Object.hasOwn(currentNode, key) && (expectedValue === undefined || Object.is((currentNode as Record<string, unknown>)[key], expectedValue))) {
            return currentNode as Record<string, unknown>;
        }
        for (const childNode of Object.values(currentNode)) {
            const childMatch = searchNode(childNode);
            if (childMatch) return childMatch;
        }
        return null;
    };
    return searchNode(node);
}
