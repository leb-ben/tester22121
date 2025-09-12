import { 
  type User, 
  type InsertUser, 
  type ScanSession,
  type Vulnerability,
  type DiscoveryResult,
  type AutomationTask,
  type ScanConfiguration,
  type ScanStatistics,
  type VulnerabilityMetrics,
  insertScanSessionSchema,
  insertVulnerabilitySchema,
  insertDiscoveryResultSchema,
  insertAutomationTaskSchema
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Scan session management
  createScanSession(session: { domain: string; baseUrl: string; configuration: ScanConfiguration }): Promise<ScanSession>;
  getScanSession(id: string): Promise<ScanSession | undefined>;
  updateScanSession(id: string, updates: Partial<ScanSession>): Promise<ScanSession | undefined>;
  getAllScanSessions(): Promise<ScanSession[]>;
  
  // Vulnerability management
  addVulnerability(vulnerability: Omit<Vulnerability, 'id' | 'discoveredAt'>): Promise<Vulnerability>;
  getVulnerabilitiesBySession(sessionId: string): Promise<Vulnerability[]>;
  getAllVulnerabilities(): Promise<Vulnerability[]>;
  getVulnerabilityMetrics(sessionId?: string): Promise<VulnerabilityMetrics>;
  
  // Discovery results
  addDiscoveryResult(result: Omit<DiscoveryResult, 'id' | 'discoveredAt'>): Promise<DiscoveryResult>;
  getDiscoveryResults(sessionId: string): Promise<DiscoveryResult[]>;
  
  // Automation tasks
  addAutomationTask(task: Omit<AutomationTask, 'id' | 'startedAt' | 'completedAt'>): Promise<AutomationTask>;
  getAutomationTasks(sessionId: string): Promise<AutomationTask[]>;
  updateAutomationTask(id: string, updates: Partial<AutomationTask>): Promise<AutomationTask | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private scanSessions: Map<string, ScanSession>;
  private vulnerabilities: Map<string, Vulnerability>;
  private discoveryResults: Map<string, DiscoveryResult>;
  private automationTasks: Map<string, AutomationTask>;

  constructor() {
    this.users = new Map();
    this.scanSessions = new Map();
    this.vulnerabilities = new Map();
    this.discoveryResults = new Map();
    this.automationTasks = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createScanSession(session: { domain: string; baseUrl: string; configuration: ScanConfiguration }): Promise<ScanSession> {
    const id = randomUUID();
    const now = new Date();
    const scanSession: ScanSession = {
      id,
      domain: session.domain,
      baseUrl: session.baseUrl,
      status: "pending",
      configuration: session.configuration,
      startedAt: now,
      completedAt: null,
      statistics: {
        urlsScanned: 0,
        vulnerabilitiesFound: 0,
        timeElapsed: 0,
        requestsSent: 0,
        responsesCaptured: 0,
        errorCount: 0
      }
    };
    this.scanSessions.set(id, scanSession);
    return scanSession;
  }

  async getScanSession(id: string): Promise<ScanSession | undefined> {
    return this.scanSessions.get(id);
  }

  async updateScanSession(id: string, updates: Partial<ScanSession>): Promise<ScanSession | undefined> {
    const session = this.scanSessions.get(id);
    if (!session) return undefined;
    
    const updated = { ...session, ...updates };
    this.scanSessions.set(id, updated);
    return updated;
  }

  async getAllScanSessions(): Promise<ScanSession[]> {
    return Array.from(this.scanSessions.values());
  }

  async addVulnerability(vulnerability: Omit<Vulnerability, 'id' | 'discoveredAt'>): Promise<Vulnerability> {
    const id = randomUUID();
    const vuln: Vulnerability = {
      ...vulnerability,
      id,
      discoveredAt: new Date()
    };
    this.vulnerabilities.set(id, vuln);
    return vuln;
  }

  async getVulnerabilitiesBySession(sessionId: string): Promise<Vulnerability[]> {
    return Array.from(this.vulnerabilities.values()).filter(v => v.sessionId === sessionId);
  }

  async getAllVulnerabilities(): Promise<Vulnerability[]> {
    return Array.from(this.vulnerabilities.values());
  }

  async getVulnerabilityMetrics(sessionId?: string): Promise<VulnerabilityMetrics> {
    const vulnerabilities = sessionId 
      ? await this.getVulnerabilitiesBySession(sessionId)
      : await this.getAllVulnerabilities();
    
    const metrics = vulnerabilities.reduce((acc, vuln) => {
      acc[vuln.severity as keyof VulnerabilityMetrics]++;
      acc.total++;
      return acc;
    }, { critical: 0, high: 0, medium: 0, low: 0, total: 0 });

    return metrics;
  }

  async addDiscoveryResult(result: Omit<DiscoveryResult, 'id' | 'discoveredAt'>): Promise<DiscoveryResult> {
    const id = randomUUID();
    const discoveryResult: DiscoveryResult = {
      ...result,
      id,
      discoveredAt: new Date()
    };
    this.discoveryResults.set(id, discoveryResult);
    return discoveryResult;
  }

  async getDiscoveryResults(sessionId: string): Promise<DiscoveryResult[]> {
    return Array.from(this.discoveryResults.values()).filter(r => r.sessionId === sessionId);
  }

  async addAutomationTask(task: Omit<AutomationTask, 'id' | 'startedAt' | 'completedAt'>): Promise<AutomationTask> {
    const id = randomUUID();
    const automationTask: AutomationTask = {
      ...task,
      id,
      startedAt: null,
      completedAt: null
    };
    this.automationTasks.set(id, automationTask);
    return automationTask;
  }

  async getAutomationTasks(sessionId: string): Promise<AutomationTask[]> {
    return Array.from(this.automationTasks.values()).filter(t => t.sessionId === sessionId);
  }

  async updateAutomationTask(id: string, updates: Partial<AutomationTask>): Promise<AutomationTask | undefined> {
    const task = this.automationTasks.get(id);
    if (!task) return undefined;
    
    const updated = { ...task, ...updates };
    this.automationTasks.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
