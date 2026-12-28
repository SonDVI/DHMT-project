import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

// Gói cả Three.js và cảnh 3D vào một trang để mở trực tiếp khi ngoại tuyến.
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife'
})
const html = await readFile('src/page.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const script = `<!--\n${license}\n-->\n<script>${outputFiles[0].text}</script>`
await writeFile('index.html', html.replace('<!-- bundle -->', () => script))
