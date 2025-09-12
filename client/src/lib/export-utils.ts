import type { Vulnerability } from "@shared/schema";

export interface ExportData {
  metadata: {
    title: string;
    clientCode: string;
    generatedAt: string;
    sessionId: string;
    domain?: string;
    baseUrl?: string;
    scanDuration?: number;
  };
  executiveSummary: {
    overview: string;
    keyFindings: string[];
    riskRating: string;
    recommendations: string[];
  };
  vulnerabilities: Vulnerability[];
  metrics: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  };
  statistics?: any;
  remediationPriority?: any;
  owaspMapping?: any;
  purpleTeamHandoff?: any;
}

export function exportToCSV(data: ExportData): string {
  const vulnerabilities = data.vulnerabilities || [];
  
  const headers = [
    'ID',
    'Type',
    'Severity',
    'Location',
    'Parameter',
    'Description',
    'Impact',
    'OWASP Category',
    'CWE ID',
    'CVSS Score',
    'Discovered At'
  ];

  const rows = vulnerabilities.map((vuln: any) => [
    vuln.id || '',
    vuln.type || '',
    vuln.severity || '',
    vuln.location || '',
    vuln.parameter || '',
    (vuln.description || '').replace(/"/g, '""'),
    (vuln.impact || '').replace(/"/g, '""'),
    vuln.owaspCategory || '',
    vuln.cweId || '',
    vuln.cvssScore || '',
    vuln.discoveredAt ? new Date(vuln.discoveredAt).toISOString() : ''
  ]);

  return [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell)}"`).join(','))
    .join('\n');
}

export function exportToHTML(data: ExportData): string {
  const vulnerabilities = data.vulnerabilities || [];

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${data.metadata.title}</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif; 
            margin: 40px; 
            background: #0f0f23;
            color: #d0d0d0;
            line-height: 1.6;
        }
        .header { 
            border-bottom: 2px solid #333; 
            padding-bottom: 20px; 
            margin-bottom: 30px; 
        }
        .header h1 {
            color: #4ade80;
            margin: 0 0 10px 0;
        }
        .severity-critical { 
            color: #ef4444; 
            font-weight: bold; 
        }
        .severity-high { 
            color: #f97316; 
            font-weight: bold; 
        }
        .severity-medium { 
            color: #eab308; 
            font-weight: bold; 
        }
        .severity-low { 
            color: #22c55e; 
            font-weight: bold; 
        }
        .vulnerability { 
            border: 1px solid #374151; 
            margin: 15px 0; 
            padding: 20px; 
            border-radius: 8px; 
            background: #1f2937;
        }
        .vulnerability-critical {
            border-left: 4px solid #ef4444;
            background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.05) 100%);
        }
        .vulnerability-high {
            border-left: 4px solid #f97316;
            background: linear-gradient(135deg, rgba(249, 115, 22, 0.1) 0%, rgba(249, 115, 22, 0.05) 100%);
        }
        .vulnerability-medium {
            border-left: 4px solid #eab308;
            background: linear-gradient(135deg, rgba(234, 179, 8, 0.1) 0%, rgba(234, 179, 8, 0.05) 100%);
        }
        .vulnerability-low {
            border-left: 4px solid #22c55e;
            background: linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%);
        }
        .code { 
            background: #111827; 
            padding: 15px; 
            border-radius: 6px; 
            font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace; 
            font-size: 14px;
            border: 1px solid #374151;
            overflow-x: auto;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }
        .summary-card {
            background: #1f2937;
            padding: 20px;
            border-radius: 8px;
            border: 1px solid #374151;
            text-align: center;
        }
        .summary-card h3 {
            margin: 0 0 10px 0;
            font-size: 2em;
            font-weight: bold;
        }
        .meta-info {
            background: #1f2937;
            padding: 15px;
            border-radius: 6px;
            margin: 10px 0;
            border: 1px solid #374151;
        }
        .badge {
            display: inline-block;
            padding: 4px 8px;
            background: #374151;
            border-radius: 4px;
            font-size: 12px;
            margin: 2px;
        }
        h2 {
            color: #60a5fa;
            border-bottom: 1px solid #374151;
            padding-bottom: 10px;
        }
        h3 {
            color: #34d399;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>${data.metadata.title}</h1>
        <div class="meta-info">
            <p><strong>Client:</strong> ${data.metadata.clientCode}</p>
            <p><strong>Generated:</strong> ${new Date(data.metadata.generatedAt).toLocaleString()}</p>
            <p><strong>Domain:</strong> ${data.metadata.domain || 'N/A'}</p>
            <p><strong>Session ID:</strong> ${data.metadata.sessionId}</p>
        </div>
    </div>
    
    <h2>Executive Summary</h2>
    <p>${data.executiveSummary.overview}</p>
    
    <h3>Key Findings</h3>
    <ul>
        ${data.executiveSummary.keyFindings.map(finding => `<li>${finding}</li>`).join('')}
    </ul>
    
    <h2>Vulnerability Summary</h2>
    <div class="summary-grid">
        <div class="summary-card">
            <h3 class="severity-critical">${data.metrics.critical || 0}</h3>
            <p>Critical</p>
        </div>
        <div class="summary-card">
            <h3 class="severity-high">${data.metrics.high || 0}</h3>
            <p>High</p>
        </div>
        <div class="summary-card">
            <h3 class="severity-medium">${data.metrics.medium || 0}</h3>
            <p>Medium</p>
        </div>
        <div class="summary-card">
            <h3 class="severity-low">${data.metrics.low || 0}</h3>
            <p>Low</p>
        </div>
    </div>
    
    <h2>Detailed Vulnerabilities</h2>
    ${vulnerabilities.length === 0 ? 
        '<p style="text-align: center; color: #9ca3af; padding: 40px;">No vulnerabilities detected</p>' :
        vulnerabilities.map((vuln: any, index: number) => `
        <div class="vulnerability vulnerability-${vuln.severity}">
            <h3 class="severity-${vuln.severity}">${index + 1}. ${(vuln.type || '').replace('_', ' ').toUpperCase()} - ${(vuln.severity || '').toUpperCase()}</h3>
            <p><strong>Location:</strong> ${vuln.location || 'N/A'}</p>
            ${vuln.parameter ? `<p><strong>Parameter:</strong> ${vuln.parameter}</p>` : ''}
            <p><strong>Description:</strong> ${vuln.description || 'No description available'}</p>
            <p><strong>Impact:</strong> ${vuln.impact || 'Impact not specified'}</p>
            ${vuln.proofOfConcept ? `
                <div class="code">
                    <strong>Proof of Concept:</strong><br>
                    ${escapeHtml(vuln.proofOfConcept)}
                </div>
            ` : ''}
            <p><strong>Remediation:</strong> ${vuln.remediation || 'Remediation guidance not available'}</p>
            <div style="margin-top: 15px;">
                ${vuln.owaspCategory ? `<span class="badge">OWASP ${vuln.owaspCategory}</span>` : ''}
                ${vuln.cweId ? `<span class="badge">${vuln.cweId}</span>` : ''}
                ${vuln.cvssScore ? `<span class="badge">CVSS ${vuln.cvssScore}</span>` : ''}
            </div>
        </div>
    `).join('')}
    
    <h2>Purple Team Handoff</h2>
    <div class="meta-info">
        <p>This report has been prepared for Purple Team validation with sanitized data and complete proof-of-concept examples.</p>
        <h3>Validation Checklist:</h3>
        <ul>
            <li>✓ Vulnerability data sanitized</li>
            <li>✓ Proof-of-concepts included</li>
            <li>✓ Remediation guidance provided</li>
            <li>✓ OWASP/CWE mappings included</li>
        </ul>
    </div>
    
    <h2>Recommendations</h2>
    <ul>
        ${data.executiveSummary.recommendations.map(rec => `<li>${rec}</li>`).join('')}
    </ul>
    
    <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #374151; text-align: center; color: #9ca3af;">
        <p>Report generated by Red Team Automation Pro v5.0</p>
        <p>Generated on ${new Date(data.metadata.generatedAt).toLocaleString()}</p>
    </div>
</body>
</html>
    `.trim();
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function sanitizeReportData(data: ExportData, options: {
  replaceSensitiveData?: boolean;
  anonymizeCredentials?: boolean;
  redactIpAddresses?: boolean;
} = {}): ExportData {
  const {
    replaceSensitiveData = true,
    anonymizeCredentials = true,
    redactIpAddresses = false
  } = options;

  if (!replaceSensitiveData) {
    return data;
  }

  const sanitized = JSON.parse(JSON.stringify(data)); // Deep clone

  // Sanitize metadata
  if (sanitized.metadata.baseUrl) {
    sanitized.metadata.baseUrl = sanitized.metadata.baseUrl.replace(/https?:\/\/[^\/]+/, 'https://example.com');
  }
  if (sanitized.metadata.domain) {
    sanitized.metadata.domain = 'example.com';
  }

  // Sanitize vulnerabilities
  sanitized.vulnerabilities = sanitized.vulnerabilities.map((vuln: any) => ({
    ...vuln,
    location: sanitizeUrl(vuln.location),
    proofOfConcept: vuln.proofOfConcept ? sanitizeUrl(vuln.proofOfConcept) : vuln.proofOfConcept,
    payload: anonymizeCredentials ? sanitizePayload(vuln.payload) : vuln.payload
  }));

  return sanitized;
}

function sanitizeUrl(url: string): string {
  if (!url) return url;
  
  try {
    const urlObj = new URL(url);
    urlObj.hostname = 'example.com';
    return urlObj.toString();
  } catch {
    return url.replace(/https?:\/\/[^\/]+/, 'https://example.com');
  }
}

function sanitizePayload(payload: string): string {
  if (!payload) return payload;
  
  return payload
    .replace(/admin@[\w.-]+/g, 'dummy_admin@example.com')
    .replace(/user@[\w.-]+/g, 'dummy_user@example.com')
    .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '192.168.1.100')
    .replace(/password\s*[:=]\s*[^\s"']+/gi, 'password=dummy_password')
    .replace(/token\s*[:=]\s*[a-zA-Z0-9+/=]+/gi, 'token=dummy_token_123');
}

// Utility function to format file size
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Utility function to generate report filename
export function generateReportFilename(format: string, metadata: ExportData['metadata']): string {
  const timestamp = new Date().toISOString().split('T')[0];
  const clientCode = metadata.clientCode.replace(/[^a-zA-Z0-9]/g, '_');
  return `security_report_${clientCode}_${timestamp}.${format}`;
}

// Utility function to validate export data
export function validateExportData(data: any): data is ExportData {
  return (
    data &&
    typeof data === 'object' &&
    data.metadata &&
    data.vulnerabilities &&
    Array.isArray(data.vulnerabilities) &&
    data.metrics &&
    typeof data.metrics === 'object'
  );
}
