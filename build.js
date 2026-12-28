import { copyFile, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';

// Gói thư viện và mã nguồn vào file JS riêng để index.html mở được ngoại tuyến.
// Sửa các file trong src/, sau đó chạy npm run build; không sửa dist/app.js.
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/main.js'],
  outfile: 'dist/app.js',
  bundle: true,
  minify: false,
  format: 'iife',
  banner: { js: '// File tự sinh từ src/main.js. Chạy npm run build để cập nhật.' },
});
await copyFile('node_modules/three/LICENSE', 'dist/THREE-LICENSE.txt');
console.log('Đã tạo dist/app.js. Mở index.html để xem cảnh.');
