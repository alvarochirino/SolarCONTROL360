// Avisa de nombres sin importar y de importaciones que sobran. Uso: npm run revisar
import js from "@eslint/js";
import globals from "globals";

const reglas = {
  "no-empty": ["error", { allowEmptyCatch: true }],
  "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrors: "none" }],
  "no-control-regex": "off",
};
/** Un componente usado sólo como <Nombre/> cuenta como usado, y debe existir. */
const jsxUsado = {
  create: c => ({
    JSXOpeningElement(n) {
      let x = n.name;
      while (x.type === "JSXMemberExpression") x = x.object;
      if (x.type !== "JSXIdentifier" || /^[a-z]/.test(x.name)) return;
      for (let s = c.sourceCode.getScope(n); s; s = s.upper)
        if (s.set.has(x.name)) return c.sourceCode.markVariableAsUsed(x.name, n);
      c.report({ node: n, message: x.name + " no está definido." });
    },
  }),
};
export default [
  { ignores: ["**/dist", "**/node_modules", "movil/.expo"] },
  js.configs.recommended,
  { files: ["frontend/**/*.js"], languageOptions: { globals: { ...globals.browser, ...globals.serviceworker } }, rules: reglas },
  {
    files: ["backend/**/*.js", "compartido/**/*.js", "*.js", "frontend/vite.config.js"],
    languageOptions: { globals: globals.node },
    rules: reglas,
  },
  {
    files: ["movil/**/*.{js,cjs}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, __DEV__: "readonly" },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { sc360: { rules: { "jsx-usado": jsxUsado } } },
    rules: {
      ...reglas,
      "sc360/jsx-usado": "error",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
];
