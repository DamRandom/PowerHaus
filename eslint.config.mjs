import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [".test-dist/**", "tests/register-alias.cjs"],
  },
  ...nextVitals,
  ...nextTs,
];

export default eslintConfig;
