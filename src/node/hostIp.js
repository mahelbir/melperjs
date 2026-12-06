import {isIPv4} from "net";
import os from "os";
import {privateIpv4Ranges} from "../helpers/node.js";

export function hostIp() {
    const publicAddress = Object.values(os.networkInterfaces()).flat().find((interfaceAddress) =>
        !interfaceAddress.internal &&
        isIPv4(interfaceAddress.address) &&
        !privateIpv4Ranges.check(interfaceAddress.address)
    );
    return publicAddress?.address ?? "127.0.0.1";
}
