import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'math', test: /[\\/]Maths[\\/]/, priority: 3 },
            { name: 'engine', test: /[\\/]Engines[\\/]/, priority: 2 },
            { name: 'scene', test: /[\\/]scene\.pure\.js$/, priority: 1 },
          ],
        },
      },
    },
  },
})
