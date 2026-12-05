import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, "..");
const distDir = join(pkgRoot, "dist");
const stylesDir = join(pkgRoot, "src", "styles");

mkdirSync(distDir, { recursive: true });

const pkgJson = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
const schemaJson = JSON.parse(
  readFileSync(join(pkgRoot, "m3e.schema.json"), "utf8"),
);
const NON_CLIENT_FILES = new Set(["index.js", "config.js", "version.js"]);
const NON_CLIENT_PREFIXES = [
  "cli/",
  "cli\\",
  "tokens/",
  "tokens\\",
  "i18n/",
  "i18n\\",
];

function prependUseClient(dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      prependUseClient(fullPath);
      continue;
    }
    if (!fullPath.endsWith(".js")) continue;
    const rel = relative(distDir, fullPath);
    if (NON_CLIENT_FILES.has(rel)) continue;
    if (NON_CLIENT_PREFIXES.some((p) => rel.startsWith(p))) continue;

    const raw = readFileSync(fullPath, "utf8");
    const trimmed = raw.trimStart();
    if (
      !trimmed.startsWith('"use client"') &&
      !trimmed.startsWith("'use client'") &&
      !trimmed.startsWith("#!")
    ) {
      writeFileSync(fullPath, `"use client";\n${raw}`, "utf8");
    }
  }
}

prependUseClient(distDir);

const cliBinPath = join(distDir, "cli", "bin.js");
if (existsSync(cliBinPath)) {
  chmodSync(cliBinPath, 0o755);
}

const versionMod = await import(join(distDir, "version.js"));
if (versionMod.M3E_PACKAGE_VERSION !== pkgJson.version) {
  throw new Error(
    `Version mismatch: src/version.ts (${versionMod.M3E_PACKAGE_VERSION}) !== package.json (${pkgJson.version})`,
  );
}
if (
  typeof schemaJson.$id !== "string" ||
  !schemaJson.$id.includes(`@${pkgJson.version}/`)
) {
  throw new Error(
    `Schema $id mismatch: m3e.schema.json (${String(schemaJson.$id)}) must reference @${pkgJson.version}/`,
  );
}

const { generateM3EStaticThemeCss } = await import(join(distDir, "config.js"));
const tokens = {
  ...(await import(join(distDir, "tokens", "motion.js"))),
  ...(await import(join(distDir, "tokens", "shapes.js"))),
  ...(await import(join(distDir, "tokens", "color.js"))),
  ...(await import(join(distDir, "tokens", "typography.js"))),
  ...(await import(join(distDir, "tokens", "elevation.js"))),
  ...(await import(join(distDir, "tokens", "topology.js"))),
};

const indexCss = readFileSync(join(stylesDir, "index.css"), "utf8");
const layerOrder = indexCss.match(/^@layer ([^;{]+);/m)[1].split(/\s*,\s*/);
const layerParts = new Map([["m3e.tokens", [generateM3EStaticThemeCss()]]]);
for (const [, file, layer] of indexCss.matchAll(/@import "([^"]+)" layer\(([^)]+)\);/g)) {
  if (!layerParts.has(layer)) layerParts.set(layer, []);
  layerParts.get(layer).push(readFileSync(join(stylesDir, file), "utf8").trim());
}
layerParts.get("m3e.base").push(tokens.generateM3ETypographyUtilityCss());
writeFileSync(
  join(distDir, "styles.css"),
  [
    `@layer ${layerOrder.join(", ")};`,
    ...layerOrder.map((l) => `@layer ${l} {\n${layerParts.get(l).join("\n\n").trim()}\n}`),
  ].join("\n\n") + "\n",
  "utf8",
);

const scrollbarCss = readFileSync(join(stylesDir, "scrollbar.css"), "utf8").trim();
mkdirSync(join(distDir, "styles"), { recursive: true });
writeFileSync(
  join(distDir, "styles", "base.css"),
  [
    `@layer ${layerOrder.join(", ")};`,
    `@layer m3e.tokens {\n${layerParts.get("m3e.tokens").join("\n\n").trim()}\n}`,
    `@layer m3e.base {\n${layerParts.get("m3e.base").join("\n\n").trim()}\n}`,
    `@layer m3e.components {\n${scrollbarCss}\n}`,
  ].join("\n\n") + "\n",
  "utf8",
);

const sharedCssPartials = [
  { file: "dropdown.css", pattern: /m3e-dropdown/ },
  { file: "control-row.css", pattern: /m3e-control-row/ },
  { file: "field.css", pattern: /m3e-field|pickerField/ },
  { file: "nav-list.css", pattern: /m3e-nav-list/ },
].map(({ file, pattern }) => ({
  pattern,
  css: readFileSync(join(stylesDir, file), "utf8").trim(),
}));

const componentsSrcDir = join(pkgRoot, "src", "components");
const internalSrcDir = join(pkgRoot, "src", "internal");
const componentDirs = readdirSync(componentsSrcDir).filter((d) =>
  existsSync(join(componentsSrcDir, d, `${d}.css`)),
);
const kebab = (name) => name.replace(/[a-z0-9][A-Z]/g, (m) => `${m[0]}-${m[1]}`).toLowerCase();
const readSources = (dir) =>
  readdirSync(dir)
    .filter((f) => !f.includes(".test.") && /\.(css|tsx?)$/.test(f))
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");

const componentInfo = new Map();
for (const dirName of componentDirs) {
  const ownText = readSources(join(componentsSrcDir, dirName));
  const internalText = [...ownText.matchAll(/from "\.\.\/\.\.\/internal\/(\w+)\.js"/g)]
    .map(([, file]) => [`${file}.tsx`, `${file}.ts`].map((f) => join(internalSrcDir, f)).find(existsSync))
    .filter(Boolean)
    .map((p) => readFileSync(p, "utf8"))
    .join("\n");
  const deps = new Set(
    [...ownText.matchAll(/from "\.\.\/(\w+)\/\w+\.js"/g)].map(([, d]) => d),
  );
  for (const other of componentDirs) {
    if (other !== dirName && new RegExp(`m3e-${kebab(other)}\\b(?!-)`).test(internalText)) {
      deps.add(other);
    }
  }
  componentInfo.set(dirName, {
    text: `${ownText}\n${internalText}`,
    deps: [...deps].filter((d) => d !== dirName && componentDirs.includes(d)),
  });
}

function collectComponents(dirName, out = []) {
  if (out.includes(dirName)) return out;
  out.push(dirName);
  for (const dep of componentInfo.get(dirName).deps) collectComponents(dep, out);
  return out;
}

for (const dirName of componentDirs) {
  const compDistDir = join(distDir, "components", dirName);
  if (!existsSync(compDistDir)) continue;

  const included = collectComponents(dirName).reverse();
  const allText = included.map((d) => componentInfo.get(d).text).join("\n");
  const chunks = sharedCssPartials
    .filter((partial) => partial.pattern.test(allText))
    .map((partial) => partial.css);
  for (const d of included) {
    chunks.push(readFileSync(join(componentsSrcDir, d, `${d}.css`), "utf8").trim());
  }

  writeFileSync(
    join(compDistDir, "styles.css"),
    `@layer ${layerOrder.join(", ")};\n\n@layer m3e.components {\n${chunks.join("\n\n").trim()}\n}\n`,
    "utf8",
  );
}

const defaultPalette = tokens.generateM3EThemeTokens({
  seedHex: "#6750A4",
  variant: "expressive",
});
const tailwindThemeLines = [
  "@theme inline {",
  "  --font-m3e-brand: var(--m3e-font-brand);",
  "  --font-m3e-plain: var(--m3e-font-plain);",
];
for (const roleKey of Object.keys(defaultPalette.light)) {
  const cssVar = tokens.roleKeyToCssVarName(roleKey);
  const roleKebab = cssVar.slice("--m3e-color-".length);
  tailwindThemeLines.push(`  --color-m3e-${roleKebab}: var(${cssVar});`);
}
for (const cornerKey of Object.keys(tokens.SHAPE_CORNER_TOKENS)) {
  const cornerKebab = cornerKey.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
  tailwindThemeLines.push(
    `  --radius-m3e-${cornerKebab}: var(--m3e-shape-corner-${cornerKebab});`,
  );
}
for (const level of Object.keys(tokens.M3E_ELEVATION_TOKENS)) {
  tailwindThemeLines.push(`  --shadow-m3e-${level}: var(--m3e-elevation-${level});`);
}
tailwindThemeLines.push("}");
writeFileSync(
  join(distDir, "tailwind.css"),
  `${tailwindThemeLines.join("\n")}\n`,
  "utf8",
);

function resolveSchemeMap(scheme) {
  const out = {};
  for (const [key, spec] of Object.entries(scheme)) {
    out[key] = tokens.resolveCrossPlatformSpring(spec, 1);
  }
  return out;
}

const shapesSummary = {};
for (const name of tokens.M3E_ALL_SHAPE_NAMES) {
  const data = tokens.MATERIAL_SHAPES[name];
  shapesSummary[name] = {
    cubicCount: data.cubics.length,
    svgPath64: tokens.cubicsToSvgPath(data.cubics, 64, 0.9),
  };
}

const payload = {
  meta: {
    package: pkgJson.name ?? "m3eui",
    version: pkgJson.version,
    specification: "Material 3 Expressive",
  },
  themes: {
    expressiveViolet: tokens.generateM3EThemeTokens({
      seedHex: "#6750A4",
      variant: "expressive",
    }),
    vibrantViolet: tokens.generateM3EThemeTokens({
      seedHex: "#6750A4",
      variant: "vibrant",
    }),
  },
  motion: {
    expressive: resolveSchemeMap(tokens.EXPRESSIVE_MOTION_SCHEME),
    standard: resolveSchemeMap(tokens.STANDARD_MOTION_SCHEME),
  },
  typography: {
    typefaces: tokens.M3E_TYPEFACE_TOKENS,
    scale: tokens.M3E_TYPOGRAPHY_TOKENS,
  },
  elevation: tokens.M3E_ELEVATION_TOKENS,
  stateLayer: tokens.M3E_STATE_LAYER_TOKENS,
  topology: {
    shapeCorners: tokens.SHAPE_CORNER_TOKENS,
    buttonSizes: tokens.BUTTON_SIZE_SPECS,
    iconButtonSizes: tokens.ICON_BUTTON_SIZE_SPECS,
    splitButtonSizes: tokens.SPLIT_BUTTON_SPECS,
    fabSizes: tokens.FAB_SIZE_SPECS,
    extendedFabSizes: tokens.EXTENDED_FAB_SPECS,
    switch: tokens.SWITCH_TOKENS,
    sliderSizes: tokens.SLIDER_SIZE_SPECS,
    select: tokens.SELECT_TOKENS,
    datePicker: tokens.DATE_PICKER_TOKENS,
    timePicker: tokens.TIME_PICKER_TOKENS,
    navigation: tokens.NAVIGATION_TOKENS,
    navigationRail: tokens.NAVIGATION_RAIL_TOKENS,
    dataTable: tokens.DATA_TABLE_TOKENS,
    skeleton: tokens.SKELETON_TOKENS,
    searchView: tokens.SEARCH_VIEW_TOKENS,
    fileUpload: tokens.FILE_UPLOAD_TOKENS,
    kbdSnippet: tokens.KBD_SNIPPET_TOKENS,
    colorPicker: tokens.COLOR_PICKER_TOKENS,
  },
  shapes: shapesSummary,
};

writeFileSync(
  join(distDir, "tokens.json"),
  `${JSON.stringify(payload, null, 2)}\n`,
  "utf8",
);
