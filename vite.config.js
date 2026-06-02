import { defineConfig } from 'vite';
import { transform, build } from 'esbuild';
import { readFile, access } from 'node:fs/promises';
import { join } from 'node:path';

/* Same classic-script contract as the production build (scripts/build.mjs):
   the app units are served as CLASSIC scripts sharing one global scope,
   not ES modules. This dev middleware mirrors that so `npm run dev`
   behaves like the built site. */
const JSX = { loader: 'jsx', jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment' };
/* platform.jsx is IIFE-wrapped so its top-level decls don't collide with
   bundle.jsx in the shared classic-script scope (see scripts/build.mjs). */
const WRAP = new Set(['/hsse/platform.jsx']);
const exists = (p) => access(p).then(() => true, () => false);

let globalsCache = null;
async function buildGlobals(root) {
  if (globalsCache) return globalsCache;
  const res = await build({
    entryPoints: [join(root, 'src', 'globals.js')],
    bundle: true, format: 'iife', write: false, target: ['es2018'],
    define: { 'process.env.NODE_ENV': '"development"' },
  });
  globalsCache = res.outputFiles[0].text;
  return globalsCache;
}

function hssePlugin(root) {
  const send = (res, code) => { res.setHeader('Content-Type', 'application/javascript'); res.end(code); };
  return {
    name: 'hsse-classic-scripts',
    configureServer(server) {
      // runs BEFORE Vite's built-in middlewares
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0];
        try {
          if (url === '/assets/globals.js') return send(res, await buildGlobals(root));

          if (url.startsWith('/hsse/') && url.endsWith('.jsx')) {
            let src = await readFile(join(root, url.slice(1)), 'utf8');
            if (WRAP.has(url)) src = `(function(){\n${src}\n})();`;
            return send(res, (await transform(src, { ...JSX, target: 'es2018' })).code);
          }

          if (url === '/hsse/platform-config.js') {
            const local = join(root, 'hsse', 'platform-config.js');
            const file = (await exists(local)) ? local : join(root, 'hsse', 'platform-config.example.js');
            return send(res, await readFile(file, 'utf8'));
          }

          if (url === '/hsse/data.js' || url === '/hsse/derive.js') {
            return send(res, await readFile(join(root, url.slice(1)), 'utf8'));
          }
        } catch (e) { return next(e); }
        next();
      });
    },
  };
}

export default defineConfig(({ command }) => {
  const root = process.cwd();
  return {
    appType: 'mpa',
    plugins: [hssePlugin(root)],
    build: { outDir: 'dist', emptyOutDir: true },
  };
});
