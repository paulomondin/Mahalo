import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  // Railway fica atrás de um proxy: usar o IP e o protocolo reais do cliente
  app.set("trust proxy", 1);
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // Arquivos do bucket (imagens de produtos)
  registerStorageProxy(app);
  
  // PagBank webhook
  app.post("/api/webhooks/pagbank", async (req, res) => {
    const { pagbankWebhook } = await import("../webhooks/pagbank");
    return pagbankWebhook(req, res);
  });

  // Export routes
  app.get("/api/export/products", async (req, res) => {
    const { exportProductsHandler } = await import("../export/products");
    return exportProductsHandler(req, res);
  });
  app.get("/api/export/customers", async (req, res) => {
    const { exportCustomersHandler } = await import("../export/customers");
    return exportCustomersHandler(req, res);
  });

  // Import routes
  app.post("/api/import/customers", async (req, res) => {
    const { importCustomersHandler } = await import("../import/customers");
    return importCustomersHandler(req, res);
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
