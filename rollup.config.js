const typescript = require('rollup-plugin-typescript2');
const { terser } = require('rollup-plugin-terser');
const pkg = require('./package.json');

const year = new Date().getFullYear();
const banner = `/*!
 * dtreejs v${pkg.version}
 * ${pkg.description}
 * (c) ${year} ${pkg.author}
 * Released under the ${pkg.license} License.
 */`;

// A fresh plugin instance per output avoids rollup-plugin-typescript2 cache
// collisions when the same input is emitted in multiple formats.
const ts = () =>
  typescript({
    clean: true,
    useTsconfigDeclarationDir: true,
    tsconfigOverride: {
      compilerOptions: {
        module: 'esnext',
        declaration: false,
        declarationMap: false,
        sourceMap: true,
      },
    },
  });

const input = 'src/index.ts';
const name = 'dtreejs';

module.exports = [
  // CommonJS (Node) + ES module (bundlers, tree-shaking)
  {
    input,
    plugins: [ts()],
    output: [
      { file: pkg.main, format: 'cjs', banner, exports: 'named', sourcemap: true },
      { file: pkg.module, format: 'es', banner, sourcemap: true },
    ],
  },
  // UMD (browser <script> / AMD / global)
  {
    input,
    plugins: [ts()],
    output: {
      file: pkg.browser,
      format: 'umd',
      name,
      banner,
      exports: 'named',
      sourcemap: true,
    },
  },
  // Minified UMD for CDNs (unpkg / jsDelivr)
  {
    input,
    plugins: [ts(), terser({ output: { comments: /^!/ } })],
    output: {
      file: pkg.unpkg,
      format: 'umd',
      name,
      banner,
      exports: 'named',
      sourcemap: true,
    },
  },
];
