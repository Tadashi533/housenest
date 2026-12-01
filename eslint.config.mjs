import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });
const config = [{ ignores: [".next*/**", "node_modules/**", "backend/vendor/**"] }, ...compat.extends("next/core-web-vitals"), { files: ["**/*.{js,jsx,mjs,cjs}"] }];
export default config;
