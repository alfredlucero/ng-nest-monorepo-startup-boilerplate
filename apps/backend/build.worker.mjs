// Bundles the NestJS app into a single ESM module for Cloudflare Workers.
//
// Why not let wrangler bundle the TypeScript directly? wrangler uses esbuild, and
// esbuild does not emit `emitDecoratorMetadata`, which Nest's constructor DI needs.
// This script transpiles our own .ts files (backend + workspace libs such as
// @boilerplate/shared-types) with the TypeScript compiler, which does emit the
// metadata, and leaves every npm package as an external import. wrangler then
// bundles node_modules itself (see `main` in wrangler.toml), which is what makes
// CommonJS deps like fastify work under `nodejs_compat`.
import { build, context } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const watch = process.argv.includes('--watch');

/** Workspace libraries (tsconfig path aliases) that must be bundled, not externalised. */
const WORKSPACE_SCOPE = '@boilerplate/';

const decoratorMetadataPlugin = {
  name: 'ts-decorator-metadata',
  setup(b) {
    b.onLoad({ filter: /\.ts$/ }, async (args) => {
      if (args.path.includes('node_modules')) return undefined;
      const source = await readFile(args.path, 'utf8');
      if (!source.includes('@')) return undefined; // no decorators: let esbuild do it
      const { outputText } = ts.transpileModule(source, {
        fileName: args.path,
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
          useDefineForClassFields: false,
          verbatimModuleSyntax: false,
          sourceMap: false,
          inlineSourceMap: true,
          inlineSources: true,
        },
      });
      return { contents: outputText, loader: 'js' };
    });
  },
};

const externalizeNpmPackagesPlugin = {
  name: 'externalize-npm-packages',
  setup(b) {
    // Bare specifiers (not relative/absolute, not our workspace scope) stay as imports.
    b.onResolve({ filter: /^[^./]/ }, (args) => {
      if (args.path.startsWith(WORKSPACE_SCOPE)) {
        return undefined;
      }
      return { path: args.path, external: true };
    });
  },
};

/** @type {import('esbuild').BuildOptions} */
const options = {
  absWorkingDir: root,
  entryPoints: [join(here, 'src/worker.ts')],
  outfile: join(root, 'dist/apps/backend/worker.mjs'),
  tsconfig: join(here, 'tsconfig.app.json'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  keepNames: true,
  sourcemap: 'linked',
  legalComments: 'none',
  logLevel: 'info',
  plugins: [externalizeNpmPackagesPlugin, decoratorMetadataPlugin],
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
