/* eslint-env node */
module.exports = {
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking",
  ],
  plugins: ["@typescript-eslint"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: "./tsconfig.eslint.json"
  },
  rules: {
    "@typescript-eslint/explicit-function-return-type": "warn",
    "@typescript-eslint/explicit-module-boundary-types": "warn",
    "@typescript-eslint/no-unsafe-assignment": "warn",
    "@typescript-eslint/no-unsafe-member-access": "warn",
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/no-unsafe-call": "warn",
    "@typescript-eslint/no-unsafe-return": "warn",
    "@typescript-eslint/no-floating-promises": "warn",
    "@typescript-eslint/no-unsafe-argument": "warn",
    "@typescript-eslint/restrict-plus-operands": "warn",
    "@typescript-eslint/require-await": "warn",
    "@typescript-eslint/restrict-template-expressions": "warn",
    "@typescript-eslint/no-misused-promises": "warn",
    "@typescript-eslint/no-empty-function": "warn",
    "@typescript-eslint/ban-types": "error",
    "@typescript-eslint/no-this-alias": "warn",
    "@typescript-eslint/no-empty-interface": "error",
    "@typescript-eslint/ban-ts-comment": "error",
    "@typescript-eslint/await-thenable": "error",
    "@typescript-eslint/typedef": [
      "warn",
      {
        variableDeclaration: true,
        arrowParameter: true,
        propertyDeclaration: true,
        memberVariableDeclaration: true,
        objectDestructuring: true,
        arrayDestructuring: true
      }
    ],
    "@typescript-eslint/member-delimiter-style": [
      "warn",
      {
        multiline: {
          delimiter: "semi",
          requireLast: true
        },
        singleline: {
          delimiter: "semi",
          requireLast: false
        }
      },
    ],
    "no-constant-condition": "warn",
    "no-empty": "error",
    "no-useless-escape": "error",
    "no-case-declarations": "error",
    "no-self-assign": "error",
    "no-prototype-builtins": "error",
    "no-fallthrough": "error",
    "no-var": "error",
    "prefer-const": "error",
    "semi": ["warn", "always"],
    "quotes": ["error", "double", { "avoidEscape": true }],
    "@typescript-eslint/no-inferrable-types": "off"
  },
  root: true,
};
