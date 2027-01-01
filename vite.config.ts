import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import { words } from './src/words.ts'

const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()

export default defineConfig({
  base: './',
  define: { __COMMIT__: JSON.stringify(commit) },
  plugins: [{
    name: 'page-title',
    transformIndexHtml: html => html.replace('<!--page-title-->', words.title),
  }],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'materials', test: /[\\/]Materials[\\/]/, priority: 0 },
            { name: 'physics', test: /cannon-es/, priority: 4 },
            { name: 'math', test: /[\\/]Maths[\\/]/, priority: 3 },
            { name: 'engine', test: /[\\/]Engines[\\/]/, priority: 2 },
            { name: 'scene', test: /[\\/]scene\.pure\.js$/, priority: 1 },
          ],
        },
      },
    },
  },
})
