import {defineConfig} from 'vite';
import {resolve} from 'node:path';

export default defineConfig({
  build:{rollupOptions:{input:{main:resolve(import.meta.dirname,'index.html'),v2Demo:resolve(import.meta.dirname,'v2-demo.html'),warmup:resolve(import.meta.dirname,'warmup.html'),v3Lab:resolve(import.meta.dirname,'v3-lab.html')}}},
});
