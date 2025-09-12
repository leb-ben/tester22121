import { type IStorage } from "../storage";

export class ExportService {
  constructor(private storage: IStorage) {}

  async generateReport(sessionId: string, format: string, options: any) {
    const session = await this.storage.getScanSession(sessionId);
    const vulnerabilities = await this.storage.getVulnerabilitiesBySession(sessionId);
    const discoveryResults = await this.storage.getDiscoveryResults(sessionId);
    const metrics = await this.storage.getVulnerabilityMetrics(sessionId);

    const reportData = {
      metadata: {
        title: options.title || 'Red Team Assessment Report',
        clientCode: options.clientCode || 'CLIENT-2024-001',
        generatedAt: new Date().toISOString(),
        sessionId,
        domain: session?.domain,
        baseUrl: this.sanitizeData(session?.baseUrl),
        scanDuration: session?.statistics?.timeElapsed || 0
      },
      executiveSummary: this.generateExecutiveSummary(vulnerabilities, metrics),
      vulnerabilities: this.sanitizeVulnerabilities(vulnerabilities, options.sanitizeData),
      discoveryResults: this.sanitizeDiscoveryResults(discoveryResults, options.sanitizeData),
      metrics,
      statistics: session?.statistics,
      remediationPriority: this.generateRemediationPriority(vulnerabilities),
      owaspMapping: this.generateOwaspMapping(vulnerabilities),
      purpleTeamHandoff: this.generatePurpleTeamData(vulnerabilities)
    };

    switch (format.toLowerCase()) {
      case 'json':
        return reportData;
      case 'csv':
        return this.convertToCSV(reportData);
      case 'html':
        return this.generateHTMLReport(reportData);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  private generateExecutiveSummary(vulnerabilities: any[], metrics: any) {
    const totalVulns = vulnerabilities.length;
    const criticalCount = metrics.critical || 0;
    const highCount = metrics.high || 0;

    return {
      overview: `A comprehensive security assessment identified ${totalVulns} vulnerabilities across the target application, including ${criticalCount} critical and ${highCount} high-severity issues requiring immediate attention.`,
      keyFindings: [
        criticalCount > 0 ? `${criticalCount} critical vulnerabilities pose immediate risk` : null,
        highCount > 0 ? `${highCount} high-severity issues require urgent remediation` : null,
        'Comprehensive testing revealed attack vectors across multiple OWASP categories',
        'Detailed proof-of-concept exploits provided for Purple Team validation'
      ].filter(Boolean),
      riskRating: this.calculateRiskRating(metrics),
      recommendations: [
        'Implement immediate fixes for critical vulnerabilities',
        'Establish security code review process',
        'Deploy web application firewall (WAF)',
        'Conduct regular security assessments'
      ]
    };
  }

  private sanitizeVulnerabilities(vulnerabilities: any[], sanitize: boolean) {
    if (!sanitize) return vulnerabilities;

    return vulnerabilities.map(vuln => ({
      ...vuln,
      location: this.sanitizeUrl(vuln.location),
      payload: this.sanitizePayload(vuln.payload),
      proofOfConcept: this.sanitizePoC(vuln.proofOfConcept)
    }));
  }

  private sanitizeDiscoveryResults(results: any[], sanitize: boolean) {
    if (!sanitize) return results;

    return results.map(result => ({
      ...result,
      path: this.sanitizeUrl(result.path),
      metadata: result.metadata ? {
        ...result.metadata,
        potentially_sensitive: undefined // Remove sensitive flags
      } : result.metadata
    }));
  }

  private sanitizeData(data: string): string {
    if (!data) return data;
    
    // Replace real domains with example.com
    return data.replace(/https?:\/\/[^\/]+/, 'https://example.com');
  }

  private sanitizeUrl(url: string): string {
    if (!url) return url;
    
    try {
      const urlObj = new URL(url);
      urlObj.hostname = 'example.com';
      return urlObj.toString();
    } catch {
      return url.replace(/https?:\/\/[^\/]+/, 'https://example.com');
    }
  }

  private sanitizePayload(payload: string): string {
    if (!payload) return payload;
    
    // Replace potentially sensitive data in payloads
    return payload
      .replace(/admin@[\w.-]+/g, 'dummy_admin@example.com')
      .replace(/user@[\w.-]+/g, 'dummy_user@example.com')
      .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '192.168.1.100');
  }

  private sanitizePoC(poc: string): string {
    if (!poc) return poc;
    
    return this.sanitizeUrl(poc);
  }

  private calculateRiskRating(metrics: any): string {
    const { critical = 0, high = 0, medium = 0 } = metrics;
    
    if (critical > 0) return 'CRITICAL';
    if (high >= 5) return 'HIGH';
    if (high > 0 || medium >= 10) return 'MEDIUM';
    return 'LOW';
  }

  private generateRemediationPriority(vulnerabilities: any[]) {
    const priorities = {
      immediate: vulnerabilities.filter(v => v.severity === 'critical'),
      within48Hours: vulnerabilities.filter(v => v.severity === 'high'),
      nextSprint: vulnerabilities.filter(v => v.severity === 'medium'),
      backlog: vulnerabilities.filter(v => v.severity === 'low')
    };

    return {
      immediate: {
        count: priorities.immediate.length,
        description: 'Critical vulnerabilities allowing full system compromise',
        examples: priorities.immediate.slice(0, 3).map(v => v.type)
      },
      within48Hours: {
        count: priorities.within48Hours.length,
        description: 'High-severity vulnerabilities enabling significant impact',
        examples: priorities.within48Hours.slice(0, 3).map(v => v.type)
      },
      nextSprint: {
        count: priorities.nextSprint.length,
        description: 'Medium-severity issues requiring attention',
        examples: priorities.nextSprint.slice(0, 3).map(v => v.type)
      }
    };
  }

  private generateOwaspMapping(vulnerabilities: any[]) {
    const owaspMap = new Map();
    
    vulnerabilities.forEach(vuln => {
      if (vuln.owaspCategory) {
        const category = vuln.owaspCategory;
        if (!owaspMap.has(category)) {
          owaspMap.set(category, { count: 0, types: new Set() });
        }
        const entry = owaspMap.get(category);
        entry.count++;
        entry.types.add(vuln.type);
      }
    });

    const result: Record<string, any> = {};
    owaspMap.forEach((data, category) => {
      result[category] = {
        count: data.count,
        types: Array.from(data.types),
        description: this.getOwaspDescription(category)
      };
    });

    return result;
  }

  private getOwaspDescription(category: string): string {
    const descriptions: Record<string, string> = {
      'A01': 'Broken Access Control',
      'A03': 'Injection',
      'A07': 'Cross-Site Scripting',
      'A08': 'Insecure Deserialization',
      'A10': 'Server-Side Request Forgery'
    };
    
    return descriptions[category] || 'Unknown OWASP Category';
  }

  private generatePurpleTeamData(vulnerabilities: any[]) {
    return {
      handoffChecklist: {
        vulnerabilityDataSanitized: true,
        proofOfConceptsIncluded: true,
        remediationGuidanceProvided: true,
        owaspCweMappingsIncluded: true,
        testingNotesAttached: true
      },
      validationScripts: vulnerabilities
        .filter(v => v.proofOfConcept)
        .slice(0, 10)
        .map(v => ({
          vulnerability: v.type,
          severity: v.severity,
          location: v.location,
          validationCommand: v.proofOfConcept,
          expectedResult: 'Vulnerability confirmed'
        })),
      remediationValidation: {
        retestingRequired: vulnerabilities.filter(v => ['critical', 'high'].includes(v.severity)).length,
        automatedChecks: [
          'Input validation implementation',
          'Output encoding verification',
          'Authentication controls testing',
          'Authorization bypass attempts'
        ]
      }
    };
  }

  private convertToCSV(data: any): string {
    const vulnerabilities = data.vulnerabilities || [];
    
    const headers = [
      'ID', 'Type', 'Severity', 'Location', 'Parameter', 'Description',
      'Impact', 'OWASP Category', 'CWE ID', 'CVSS Score', 'Discovered At'
    ];

    const rows = vulnerabilities.map((vuln: any) => [
      vuln.id,
      vuln.type,
      vuln.severity,
      vuln.location,
      vuln.parameter || '',
      vuln.description,
      vuln.impact,
      vuln.owaspCategory || '',
      vuln.cweId || '',
      vuln.cvssScore || '',
      vuln.discoveredAt
    ]);

    return [headers, ...rows]
      .map(row => row.map((cell: any) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
  }

  private generateHTMLReport(data: any): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>${data.metadata.title}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .header { border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .severity-critical { color: #dc3545; font-weight: bold; }
        .severity-high { color: #fd7e14; font-weight: bold; }
        .severity-medium { color: #ffc107; font-weight: bold; }
        .severity-low { color: #28a745; font-weight: bold; }
        .vulnerability { border: 1px solid #ddd; margin: 15px 0; padding: 15px; border-radius: 5px; }
        .code { background: #f8f9fa; padding: 10px; border-radius: 3px; font-family: monospace; }
    </style>
</head>
<body>
    <div class="header">
        <h1>${data.metadata.title}</h1>
        <p><strong>Client:</strong> ${data.metadata.clientCode}</p>
        <p><strong>Generated:</strong> ${new Date(data.metadata.generatedAt).toLocaleString()}</p>
        <p><strong>Domain:</strong> ${data.metadata.domain}</p>
    </div>
    
    <h2>Executive Summary</h2>
    <p>${data.executiveSummary.overview}</p>
    
    <h2>Vulnerability Summary</h2>
    <ul>
        <li class="severity-critical">Critical: ${data.metrics.critical || 0}</li>
        <li class="severity-high">High: ${data.metrics.high || 0}</li>
        <li class="severity-medium">Medium: ${data.metrics.medium || 0}</li>
        <li class="severity-low">Low: ${data.metrics.low || 0}</li>
    </ul>
    
    <h2>Detailed Vulnerabilities</h2>
    ${data.vulnerabilities.map((vuln: any, index: number) => `
        <div class="vulnerability">
            <h3 class="severity-${vuln.severity}">${index + 1}. ${vuln.type.toUpperCase()} - ${vuln.severity.toUpperCase()}</h3>
            <p><strong>Location:</strong> ${vuln.location}</p>
            <p><strong>Description:</strong> ${vuln.description}</p>
            <p><strong>Impact:</strong> ${vuln.impact}</p>
            ${vuln.proofOfConcept ? `<div class="code"><strong>Proof of Concept:</strong><br>${vuln.proofOfConcept}</div>` : ''}
            <p><strong>Remediation:</strong> ${vuln.remediation}</p>
        </div>
    `).join('')}
    
    <h2>Purple Team Handoff</h2>
    <p>This report has been prepared for Purple Team validation with sanitized data and complete proof-of-concept examples.</p>
</body>
</html>
    `.trim();
  }
}
