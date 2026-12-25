import {defineConfig, type UserConfig} from "tsdown";

const config: UserConfig = defineConfig({
    entry: ["src/**/*.ts"],
    format: ["esm", "cjs"],
    platform: "node",
    target: "node18",
    fixedExtension: true,
    unbundle: true,
    dts: true,
    clean: true,
    outputOptions: {strict: true},
});

export default config;
