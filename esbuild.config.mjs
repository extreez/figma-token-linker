import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isWatch = process.argv.includes('--watch');

// Build the main plugin code (sandbox)
const codeBuildOptions = {
    entryPoints: [resolve(__dirname, 'src/code.ts')],
    bundle: true,
    outfile: resolve(__dirname, 'dist/code.js'),
    target: 'es2017',
    format: 'iife',
    sourcemap: false,
    minify: !isWatch,
    logLevel: 'info',
};

// Build the UI code
const uiBuildOptions = {
    entryPoints: [resolve(__dirname, 'src/ui.ts')],
    bundle: true,
    outfile: resolve(__dirname, 'dist/ui.js'),
    target: 'es2017',
    format: 'iife',
    sourcemap: false,
    minify: !isWatch,
    logLevel: 'info',
};

// Plugin to inline JS + CSS into HTML after UI build
const inlineHtmlPlugin = {
    name: 'inline-html',
    setup(build) {
        build.onEnd((result) => {
            if (result.errors.length > 0) return;

            try {
                const htmlTemplate = readFileSync(resolve(__dirname, 'src/ui.html'), 'utf-8');
                const cssContent = readFileSync(resolve(__dirname, 'src/ui.css'), 'utf-8');
                const jsContent = readFileSync(resolve(__dirname, 'dist/ui.js'), 'utf-8');

                const finalHtml = htmlTemplate
                    .replace('/* __INLINE_CSS__ */', cssContent)
                    .replace('/* __INLINE_JS__ */', jsContent);

                mkdirSync(resolve(__dirname, 'dist'), { recursive: true });
                writeFileSync(resolve(__dirname, 'dist/ui.html'), finalHtml);

                console.log('  ✅ UI HTML assembled with inline CSS + JS');
            } catch (err) {
                console.error('  ❌ Error assembling HTML:', err.message);
            }
        });
    }
};

async function build() {
    // Ensure dist directory exists
    mkdirSync(resolve(__dirname, 'dist'), { recursive: true });

    if (isWatch) {
        // Watch mode — rebuild on changes
        const codeCtx = await esbuild.context(codeBuildOptions);
        const uiCtx = await esbuild.context({
            ...uiBuildOptions,
            plugins: [inlineHtmlPlugin],
        });

        await codeCtx.watch();
        await uiCtx.watch();

        console.log('👀 Watching for changes...');
    } else {
        // One-time build
        await esbuild.build(codeBuildOptions);
        await esbuild.build({
            ...uiBuildOptions,
            plugins: [inlineHtmlPlugin],
        });

        console.log('🎉 Build complete!');
    }
}

build().catch((err) => {
    console.error(err);
    process.exit(1);
});
