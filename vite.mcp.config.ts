import { defineConfig } from 'vite';

// Build du serveur MCP : un seul fichier Node, dépendances laissées dans node_modules.
export default defineConfig({
  build: {
    ssr: 'mcp/server.ts',
    outDir: 'mcp/dist',
    target: 'node22',
    emptyOutDir: true,
    rolldownOptions: { output: { entryFileNames: 'server.js' } },
  },
});
