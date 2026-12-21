import { createServer } from 'vite';

async function start() {
  try {
    const server = await createServer({
      configFile: true,
    });
    await server.listen();
    console.log('✅ Vite dev server started!');
    server.printUrls();
  } catch (error) {
    console.error('❌ Error starting Vite:', error);
    process.exit(1);
  }
}

start();
