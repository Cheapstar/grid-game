// Imported only after a cache miss from the explicit bake CLI.
import { createServer } from 'vite';
import { chromium } from 'playwright';

export async function session() {
  const server = await createServer({configFile:false, mode:'baker', logLevel:'error',
    optimizeDeps:{entries:['frontend/tools/sprite-baker/renderer/index.html']},
    server:{host:'127.0.0.1', port:0, hmr:false, watch:null}});
  let browser, page;
  async function close() {
    try {
      if (page && !page.isClosed()) await page.evaluate(()=>window.baker?.dispose());
    } finally {
      try { await browser?.close(); } finally { await server.close(); }
    }
  }
  try {
    await server.listen();
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
      handleSIGINT:false, handleSIGTERM:false, args:['--enable-unsafe-swiftshader']});
    page = await browser.newPage();
    page.on('pageerror',err=>console.error(err));
    page.on('console',msg=>{ if (msg.type()==='error') console.error(msg.text()); });
    await page.goto(server.resolvedUrls.local[0]+'frontend/tools/sprite-baker/renderer/index.html');
    await page.waitForFunction(()=>!!window.baker);
    return {
      select:opts=>page.evaluate(opts=>window.baker.select(opts),opts),
      frame:opts=>page.evaluate(opts=>window.baker.render(opts),opts),
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}
