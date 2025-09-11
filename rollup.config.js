import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import dts from 'rollup-plugin-dts';
import { readFileSync } from 'fs';

const packageJson = JSON.parse(readFileSync('./package.json', 'utf8'));

export default [
  {
    input: 'src/index.ts',
    output: [
      {
        file: packageJson.main,
        format: 'cjs',
        sourcemap: true,
        name: 'Telescope'
      },
      {
        file: packageJson.module,
        format: 'esm',
        sourcemap: true
      },
      {
        file: 'dist/telescope.umd.js',
        format: 'umd',
        sourcemap: true,
        name: 'Telescope'
      },
      {
        file: 'dist/telescope.umd.min.js',
        format: 'umd',
        sourcemap: true,
        name: 'Telescope',
        plugins: [terser()]
      }
    ],
    plugins: [
      resolve({
        browser: true,
        preferBuiltins: false
      }),
      commonjs(),
      typescript({
        tsconfig: './tsconfig.json'
      })
    ],
    external: ['stacktrace-js']
  },
  // Standalone script with auto-initialization
  {
    input: 'src/standalone.ts',
    output: [
      {
        file: 'dist/telescope.standalone.js',
        format: 'iife',
        sourcemap: false,
        name: 'Telescope'
      },
      {
        file: 'dist/telescope.standalone.min.js',
        format: 'iife',
        sourcemap: false,
        name: 'Telescope',
        plugins: [terser()]
      }
    ],
    plugins: [
      resolve({
        browser: true,
        preferBuiltins: false
      }),
      commonjs(),
      typescript({
        tsconfig: './tsconfig.json'
      })
    ]
  },
  {
    input: 'dist/index.d.ts',
    output: [{ file: 'dist/index.d.ts', format: 'esm' }],
    plugins: [dts()],
    external: [/\.css$/]
  }
];
