import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { VulnerabilityScanner } from "./services/vulnerability-scanner";
import { SiteDiscovery } from "./services/site-discovery";
import { BrowserAutomation } from "./services/browser-automation";
import { ExportService } from "./services/export-service";
import { scanConfigurationSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Initialize services
  const vulnerabilityScanner = new VulnerabilityScanner(storage);
  const siteDiscovery = new SiteDiscovery(storage);
  const browserAutomation = new BrowserAutomation(storage);
  const exportService = new ExportService(storage);

  // WebSocket setup for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('Client connected to WebSocket');

    ws.on('close', () => {
      clients.delete(ws);
      console.log('Client disconnected from WebSocket');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });

  // Broadcast function for real-time updates
  const broadcast = (data: any) => {
    const message = JSON.stringify(data);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };

  // API Routes

  // Scan session management
  app.post('/api/scan/start', async (req, res) => {
    try {
      const config = scanConfigurationSchema.parse(req.body);
      const domain = new URL(config.baseUrl).hostname;
      
      const session = await storage.createScanSession({
        domain,
        baseUrl: config.baseUrl,
        configuration: config
      });

      // Start background scanning
      vulnerabilityScanner.startScan(session.id, broadcast);
      
      res.json({ success: true, sessionId: session.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/scan/:sessionId', async (req, res) => {
    try {
      const session = await storage.getScanSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/scan/:sessionId/vulnerabilities', async (req, res) => {
    try {
      const vulnerabilities = await storage.getVulnerabilitiesBySession(req.params.sessionId);
      res.json(vulnerabilities);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Site discovery
  app.post('/api/discovery/start', async (req, res) => {
    try {
      const { sessionId } = req.body;
      const session = await storage.getScanSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      // Start background discovery
      siteDiscovery.startDiscovery(sessionId, session.baseUrl, broadcast);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/discovery/:sessionId/results', async (req, res) => {
    try {
      const results = await storage.getDiscoveryResults(req.params.sessionId);
      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Browser automation
  app.post('/api/automation/start', async (req, res) => {
    try {
      const { sessionId, tasks } = req.body;
      const session = await storage.getScanSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      // Queue automation tasks
      const taskPromises = tasks.map((task: any) => 
        storage.addAutomationTask({
          sessionId,
          taskType: task.type,
          targetUrl: task.url,
          status: 'queued',
          script: task.script || null,
          browserSession: null,
          results: null
        })
      );

      await Promise.all(taskPromises);
      
      // Start automation
      browserAutomation.startAutomation(sessionId, broadcast);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/automation/:sessionId/tasks', async (req, res) => {
    try {
      const tasks = await storage.getAutomationTasks(req.params.sessionId);
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Export and reporting
  app.post('/api/export/report', async (req, res) => {
    try {
      const { sessionId, format, options } = req.body;
      const session = await storage.getScanSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const reportData = await exportService.generateReport(sessionId, format, options);
      
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="security-report-${sessionId}.${format}"`);
      res.json(reportData);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Dashboard data
  app.get('/api/dashboard/metrics', async (req, res) => {
    try {
      const sessions = await storage.getAllScanSessions();
      const allVulnerabilities = await storage.getAllVulnerabilities();
      const metrics = await storage.getVulnerabilityMetrics();

      res.json({
        totalSessions: sessions.length,
        activeSessions: sessions.filter(s => s.status === 'running').length,
        totalVulnerabilities: allVulnerabilities.length,
        metrics
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
