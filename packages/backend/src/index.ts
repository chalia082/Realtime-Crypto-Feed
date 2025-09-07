import { fastify } from "fastify";
import { fastifyConnectPlugin } from "@connectrpc/connect-fastify";
import { registerCryptoPriceRoutes } from "./services/connectrpc.service.js";
import { tickerManagementService } from "./services/ticker-management.service.js";

async function startServer() {
  const server = fastify({
    logger: false,
  });

  await server.register(import('@fastify/cors'), {
    origin: ['http://localhost:3000'],
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Connect-Protocol-Version', 'Accept']  
  });

  await server.register(fastifyConnectPlugin, {
    routes: (router) => {
      registerCryptoPriceRoutes(router);
    },
  });

  server.get('/health', async () => {
    return {
      status: 'ok',
      service: 'crypto-scraper',
      timestamp: new Date().toISOString(),
    };
  });

  try {
    const port = 8080;
    await server.listen({ port, host: '0.0.0.0' });
    console.log(` ConnectRPC server running on http://localhost:${port} `);
    console.log(` Crypto Price Service ready! `);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  console.log('\n Shutting down server...');
  process.exit(0);
});

startServer();

process.on("SIGINT", async () => {
  await tickerManagementService.shutdown();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await tickerManagementService.shutdown();
  process.exit(0);
});