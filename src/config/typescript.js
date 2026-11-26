import * as nodeFs from "node:fs";

import tsdocPlugin from "eslint-plugin-tsdoc";
import tseslint from "typescript-eslint";

import * as sections from "../sections.js";

const getTslibConfig = () => {
  const pkgData = nodeFs.readFileSync("package.json", "utf8");
  const pkg = JSON.parse(pkgData);
  const tslib = pkg.tslib;
  if (!tslib) return {tolerant: false};
  return {tolerant: Boolean(tslib.tolerant)};
};

const filterForFiles = (rules, files) => rules.map((c) => ({...c, files}));

/**
 * Apply the recommended typescript-eslint configuration plus KeeeX tweaks.
 *
 * @param configResult - The eslint configuration object currently being built.
 */
// eslint-disable-next-line max-lines-per-function
export const apply = (configResult, eslintConfig) => {
  if (!eslintConfig.typescript) return;
  const tsExts = ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"];
  configResult.push(
    ...filterForFiles(
      [...tseslint.configs.recommendedTypeChecked, ...tseslint.configs.stylisticTypeChecked],
      tsExts,
    ),
  );
  if (!eslintConfig.noBase) configResult.push(tseslint.configs.eslintRecommended);
  const section = sections.getNamedSection(configResult, "keeex/typescript-parserOptions");
  section.files = tsExts;
  sections.sectionAddOption(section, "languageOptions", "parserOptions", {
    projectService: true,
    tsConfigRootDir: import.meta.dirname,
  });
  const override = sections.getNamedSection(configResult, "keeex/typescript-override");
  override.files = tsExts;
  const eslintOverride = sections.getNamedSection(configResult, "keeex/eslint-override");
  const overrule = (name, defaultValue = "error") =>
    sections.configureRules(override, "", {
      [name]: "off",
      [`@typescript-eslint/${name}`]: eslintOverride.rules?.[name] ?? defaultValue,
    });
  sections.configureRules(override, "@typescript-eslint", {
    "array-type": ["error", {default: "generic", readonly: "generic"}],
    "consistent-type-imports": ["error", {fixStyle: "inline-type-imports"}],
    "explicit-function-return-type": "warn",
    "explicit-member-accessibility": "error",
    "explicit-module-boundary-types": "error",
    "naming-convention": "error",
    "no-deprecated": "warn",
    "no-dynamic-delete": "warn",
    "no-unnecessary-boolean-literal-compare": "warn",
    "no-unnecessary-condition": ["warn", {allowConstantLoopConditions: true}],
    "no-unnecessary-template-expression": "warn",
    "parameter-properties": "error",
    "prefer-readonly": "warn",
    "prefer-return-this-type": "warn",
    "return-await": "error",
    "unified-signatures": "error",
  });
  for (const baseRule of [
    "class-methods-use-this",
    "default-param-last",
    "dot-notation",
    "init-declarations",
    "max-params",
    "no-array-constructor",
    "no-implied-eval",
    "no-loop-func",
    "no-magic-numbers",
    "no-shadow",
    "no-unused-expressions",
    "no-unused-vars",
    "no-use-before-define",
    "no-useless-constructor",
    "prefer-promise-reject-errors",
    "require-await",
  ]) {
    overrule(baseRule);
  }
  sections.configureRules(override, "", {"no-return-await": "off"});
  configResult.push({
    files: tsExts,
    name: "tsdoc/recommended",
    plugins: {tsdoc: tsdocPlugin},
    rules: {"tsdoc/syntax": "warn"},
  });
  const tslib = getTslibConfig();
  if (tslib.tolerant) {
    const relax = sections.getNamedSection(configResult, "keeex/typescript-migration");
    sections.configureRules(relax, "@typescript-eslint", {
      '@typescript-eslint/ban-ts-comment': ['error', {
        'ts-expect-error': 'allow-with-description',
        'ts-nocheck': 'allow-with-description',
      }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-this-alias': 'warn',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
    });
  }
};
