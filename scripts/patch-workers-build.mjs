// One-shot build patches for the Cloudflare Workers deployment.
// Run after `npm install` and after every `npx prisma generate`:
//   node scripts/patch-workers-build.mjs
//
// 1. OpenNext copyTracedFiles — symlinkSync needs admin/Developer-Mode on
//    Windows; use a junction (directory links, no privilege) with a
//    recursive-copy fallback.
// 2. Prisma generated client — the wasm-worker-loader uses a DYNAMIC
//    `import('./query_compiler_bg.wasm')`, which esbuild leaves as a runtime
//    resolution that workerd cannot serve. Rewrite it to a STATIC import so
//    wrangler compiles it into the worker as a CompiledWasm module.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

let failed = false;

function patch(file, needle, replacement, label) {
  if (!existsSync(file)) {
    console.error(`✗ ${label}: file not found (${file})`);
    failed = true;
    return;
  }
  const src = readFileSync(file, 'utf8');
  if (src.includes(replacement.slice(0, 40))) {
    console.log(`✓ ${label}: already patched`);
    return;
  }
  if (!src.includes(needle)) {
    console.error(`✗ ${label}: needle not found — upstream changed? (${file})`);
    failed = true;
    return;
  }
  writeFileSync(file, src.replace(needle, replacement), 'utf8');
  console.log(`✓ ${label}: patched`);
}

// 1. OpenNext Windows symlink fix.
patch(
  'node_modules/@opennextjs/aws/dist/build/copyTracedFiles.js',
  'symlinkSync(symlink, to);',
  `{
                    const linkTarget = path.isAbsolute(symlink)
                        ? symlink
                        : path.resolve(path.dirname(from), symlink);
                    try {
                        symlinkSync(linkTarget, to, "junction");
                    }
                    catch (e2) {
                        if (e2.code !== "EEXIST") {
                            cpSync(linkTarget, to, { recursive: true });
                        }
                    }
                }`,
  'opennext-windows-symlink',
);

// 2. Prisma wasm loader — dynamic -> static import.
patch(
  'node_modules/.prisma/client/wasm-worker-loader.mjs',
  "export default import('./query_compiler_bg.wasm')",
  `import wasm from './query_compiler_bg.wasm';
export default Promise.resolve({ default: wasm });`,
  'prisma-wasm-static-import',
);

// 3. Prisma generated index.js — some generate modes embed a
//    fs.readFileSync(path.join(dirname, 'query_compiler_bg.wasm')) loader,
//    which cannot work on Workers (the file is not in the bundle). Route it
//    through a graph-resolvable .wasm import that wrangler compiles as
//    CompiledWasm instead. Idempotent on both generate variants.
const idxFile = 'node_modules/.prisma/client/index.js';
if (!existsSync(idxFile)) {
  console.error('✗ prisma-index-wasm: file not found (node_modules/.prisma/client/index.js)');
  failed = true;
} else {
  const src = readFileSync(idxFile, 'utf8');
  if (src.includes("await import('./query_compiler_bg.wasm')")) {
    console.log('✓ prisma-index-wasm: already patched');
  } else {
    const needleRe =
      /getQueryCompilerWasmModule: async \(\) => \{[\s\S]{0,400}?readFileSync[\s\S]{0,400}?new WebAssembly\.Module\(queryCompilerWasmFileBytes\)\s*\n(\s*)\}/;
    if (!needleRe.test(src)) {
      console.log('ℹ prisma-index-wasm: readFileSync variant not present — nothing to patch');
    } else {
      writeFileSync(
        idxFile,
        src.replace(
          needleRe,
          "getQueryCompilerWasmModule: async () => (await import('./query_compiler_bg.wasm')).default",
        ),
        'utf8',
      );
      console.log('✓ prisma-index-wasm: patched');
    }
  }
}

process.exit(failed ? 1 : 0);
