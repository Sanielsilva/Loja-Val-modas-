import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const DB_PATH = path.join(process.cwd(), "db.json");

// Initial state placeholders - we load from db.json if exists
let globalTenants: any[] = [];
let globalProducts: any[] = [];
let lastUpdated: number = Date.now();
let revision: number = 1;
let lastSenderId: string = "";

try {
  if (fs.existsSync(DB_PATH)) {
    const data = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
    globalTenants = data.tenants || [];
    globalProducts = data.products || [];
    lastUpdated = data.lastUpdated || Date.now();
    revision = data.revision || 1;
    lastSenderId = data.lastSenderId || "";
    console.log(`[Database] Loaded persistent state from db.json. Tenants: ${globalTenants.length}, Products: ${globalProducts.length}, Revision: ${revision}`);
  } else {
    console.log("[Database] No persistent db.json found. Starting fresh.");
  }
} catch (e) {
  console.error("[Database] Error reading db.json:", e);
}

const saveDb = () => {
  fs.writeFile(DB_PATH, JSON.stringify({
    tenants: globalTenants,
    products: globalProducts,
    lastUpdated,
    revision,
    lastSenderId
  }, null, 2), "utf-8", (err) => {
    if (err) {
      console.error("[Database] Error saving db.json:", err);
    } else {
      console.log(`[Database] Successfully saved state to db.json (async), Revision: ${revision}`);
    }
  });
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

// API Route - Get synced app state
  app.get("/api/tenants-sync", (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.json({
      tenants: globalTenants,
      products: globalProducts,
      lastUpdated,
      revision,
      lastSenderId
    });
  });

  // API Route - Get only the last updated timestamp (ultra-lightweight payload)
  app.get("/api/last-updated", (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.json({ lastUpdated, revision, lastSenderId });
  });

  // Client pooling/connection registry for Server-Sent Events
  let sseClients: any[] = [];

  const broadcast = () => {
    const payload = JSON.stringify({
      tenants: globalTenants,
      products: globalProducts,
      lastUpdated,
      revision,
      lastSenderId
    });
    sseClients.forEach(client => {
      try {
        client.write(`data: ${payload}\n\n`);
        if (typeof client.flush === 'function') {
          client.flush();
        }
      } catch (err) {
        // Safe skip failed clients
      }
    });
  };

  // Heartbeat to prevent intermediate proxies (Cloud Run / Nginx) from dropping idle connections
  const keepAliveInterval = setInterval(() => {
    sseClients.forEach(client => {
      try {
        client.write(':ping\n\n');
        if (typeof client.flush === 'function') {
          client.flush();
        }
      } catch (err) {
        // Safe skip failed clients
      }
    });
  }, 10000); // Send keepalive every 10 seconds

  app.get("/api/updates-stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // Prevent Nginx buffering
    res.flushHeaders();

    // Send immediate initial state
    const payload = JSON.stringify({
      tenants: globalTenants,
      products: globalProducts,
      lastUpdated,
      revision,
      lastSenderId
    });
    res.write(`data: ${payload}\n\n`);

    sseClients.push(res);

    req.on("close", () => {
      sseClients = sseClients.filter(c => c !== res);
    });
  });

  // API Route - Update synced app state from SaaS Matriz / Console
  app.post("/api/tenants-sync", (req, res) => {
    const { tenants, products, clientId } = req.body;
    
    if (Array.isArray(tenants)) {
      globalTenants = tenants;
    }
    if (Array.isArray(products)) {
      globalProducts = products;
    }
    lastUpdated = Date.now();
    revision++;
    if (clientId) {
      lastSenderId = clientId;
    }
    
    // Persist to disk
    saveDb();

    // Instant broadcast!
    broadcast();
    
    res.json({
      success: true,
      tenants: globalTenants,
      products: globalProducts,
      lastUpdated,
      revision,
      lastSenderId
    });
  });

  // API Route - Batch Update and propagate layouts, themes, and configuration parameters in a resilient queue (Atualização em Lote)
  app.post("/api/batch-update", async (req, res) => {
    const { layoutConfig, productsList, tenantIds, triggerSource } = req.body;
    
    console.log(`[Batch Update] Triggered batch-propagation by ${triggerSource || 'API Gateway'}.`);

    // 1. Update backend live products list if provided
    if (Array.isArray(productsList)) {
      globalProducts = productsList;
    }

    // 2. Propagate Layout Config to selected tenants or all active tenants
    if (layoutConfig) {
      globalTenants = globalTenants.map(tenant => {
        // If specific tenantIds are sent, filter for them; otherwise update everyone except SaaS administrative dashboard
        if (!tenantIds || tenantIds.includes(tenant.id)) {
          const mergedColors = {
            ...tenant.colors,
            ...(layoutConfig.colors || {})
          };
          return {
            ...tenant,
            ...layoutConfig,
            colors: mergedColors,
            commissionRatePercent: typeof layoutConfig.commissionRatePercent === 'number' 
              ? layoutConfig.commissionRatePercent 
              : tenant.commissionRatePercent,
            lastBatchUpdated: Date.now()
          };
        }
        return tenant;
      });
    }

    // Bump global revision indexes to flag live subscribers to reload
    lastUpdated = Date.now();
    revision++;
    
    // Save to server-side durable database (db.json)
    saveDb();

    // 3. Instant EventSource (SSE) broadcast to update child apps visible on-screen instantly!
    broadcast();

    // 4. Asynchronous Queue Processing - Mock external webhooks / remote flutterflow/glide/react child setups in background!
    // Using defensive Promise.all to preserve speed, timeout controls, and isolate failures
    const targetTenants = globalTenants.filter(t => !tenantIds || tenantIds.includes(t.id));
    const webhookResults: any[] = [];

    const executionQueue = targetTenants.map(async (tenant) => {
      const startTime = Date.now();
      const mockWebhookUrl = `https://api.valmodas-multi.com/v1/sync/tenant-${tenant.id}`;
      
      try {
        // Simulate real-world network propagation delay (100ms - 300ms) with timeout limit
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error("Timeout connecting to remote instance")), 1500);
          setTimeout(() => {
            clearTimeout(timeout);
            // Simulate 95% API connection success rate
            if (Math.random() > 0.05) {
              resolve(true);
            } else {
              reject(new Error("API Remote Endpoint error 502 Bad Gateway"));
            }
          }, 150 + Math.random() * 200);
        });

        webhookResults.push({
          tenantId: tenant.id,
          tenantName: tenant.name,
          webhook: mockWebhookUrl,
          status: "SUCCESS",
          statusCode: 200,
          durationMs: Date.now() - startTime,
          message: "Layout details & catalog synchronized."
        });
      } catch (err: any) {
        // Individual tenant webhook fail is captured isolated - does not interrupt other dispatches!
        webhookResults.push({
          tenantId: tenant.id,
          tenantName: tenant.name,
          webhook: mockWebhookUrl,
          status: "FAILED",
          statusCode: err.message.includes("Timeout") ? 504 : 502,
          durationMs: Date.now() - startTime,
          message: err.message || "Failed to reach remote app endpoint"
        });
      }
    });

    // Execute batch propagation concurrently
    await Promise.all(executionQueue);

    res.json({
      success: true,
      message: "Propagação da matriz em lote executada.",
      revision,
      lastUpdated,
      auditLog: {
        timestamp: Date.now(),
        action: "SaaS_BATCH_PROPAGATION",
        revision,
        layoutConfig,
        productsCount: Array.isArray(productsList) ? productsList.length : 0,
        affectedTenantsCount: targetTenants.length,
        webhookResults
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
