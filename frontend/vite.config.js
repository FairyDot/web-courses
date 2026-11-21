import { defineConfig } from 'vite';
const proxy = { '/api': { target: process.env.API_TARGET || 'http://127.0.0.1:3000', changeOrigin: true, rewrite: path => path.slice(4) } };
export default defineConfig({ server: { proxy }, preview: { proxy } });
