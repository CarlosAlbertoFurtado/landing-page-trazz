import { createServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  console.log('🚀 Starting Vite server...');
  try {
    const server = await createServer({
      configFile: path.join(__dirname, 'vite.config.js'),
      root: __dirname,
      server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: true,
      },
    });
    
    await server.listen();
    
    console.log('✅ Vite server started successfully!');
    server.printUrls();
    
    // Keep process alive
    process.stdin.resume();
  } catch (error) {
    console.error('❌ Error starting Vite:');
    console.error('  Name:', error.name);
    console.error('  Message:', error.message);
    if (error.stack) {
      console.error('  Stack:', error.stack);
    }
    process.exit(1);
  }
}

main();
