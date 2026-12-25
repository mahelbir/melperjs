import {isIPv4} from "net";
import os from "os";
import type {NetworkInterfaceInfo} from "os";
import {privateIpv4Ranges} from "../helpers/node.ts";

export function hostIp(): string {
    const publicAddress = Object.values(os.networkInterfaces() as Record<string, NetworkInterfaceInfo[]>).flat().find((interfaceAddress) =>
        !interfaceAddress.internal &&
        isIPv4(interfaceAddress.address) &&
        !privateIpv4Ranges.check(interfaceAddress.address)
    );
    return publicAddress?.address ?? "127.0.0.1";
}
