export interface ScanPayload {
  type: 'xss' | 'sqli' | 'csrf' | 'directory_traversal';
  payload: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface ScanResult {
  url: string;
  parameter?: string;
  payload: ScanPayload;
  vulnerable: boolean;
  response?: {
    status: number;
    headers: Record<string, string>;
    body: string;
  };
  confidence: number;
  timestamp: number;
}

export class ScannerEngine {
  private payloads: Record<string, ScanPayload[]> = {
    xss: [
      {
        type: 'xss',
        payload: '<script>alert("XSS")</script>',
        description: 'Basic script injection',
        riskLevel: 'high'
      },
      {
        type: 'xss',
        payload: '"><script>alert("XSS")</script>',
        description: 'HTML context break',
        riskLevel: 'high'
      },
      {
        type: 'xss',
        payload: 'javascript:alert("XSS")',
        description: 'JavaScript protocol',
        riskLevel: 'medium'
      },
      {
        type: 'xss',
        payload: '<img src=x onerror=alert("XSS")>',
        description: 'Image tag injection',
        riskLevel: 'high'
      },
      {
        type: 'xss',
        payload: '<svg onload=alert("XSS")>',
        description: 'SVG element injection',
        riskLevel: 'high'
      }
    ],
    sqli: [
      {
        type: 'sqli',
        payload: "' OR '1'='1",
        description: 'Basic OR injection',
        riskLevel: 'critical'
      },
      {
        type: 'sqli',
        payload: "' UNION SELECT NULL--",
        description: 'Union-based injection',
        riskLevel: 'critical'
      },
      {
        type: 'sqli',
        payload: "'; DROP TABLE users--",
        description: 'Destructive injection',
        riskLevel: 'critical'
      },
      {
        type: 'sqli',
        payload: "1' AND SLEEP(5)--",
        description: 'Time-based blind injection',
        riskLevel: 'high'
      },
      {
        type: 'sqli',
        payload: "' AND 1=1--",
        description: 'Boolean-based blind injection',
        riskLevel: 'high'
      }
    ],
    csrf: [
      {
        type: 'csrf',
        payload: '<form action="/admin/delete" method="POST"><input name="id" value="1"><input type="submit" value="Delete"></form>',
        description: 'Cross-site form submission',
        riskLevel: 'medium'
      }
    ],
    directory_traversal: [
      {
        type: 'directory_traversal',
        payload: '../../../etc/passwd',
        description: 'Unix path traversal',
        riskLevel: 'high'
      },
      {
        type: 'directory_traversal',
        payload: '..\\..\\..\\windows\\system32\\drivers\\etc\\hosts',
        description: 'Windows path traversal',
        riskLevel: 'high'
      },
      {
        type: 'directory_traversal',
        payload: '%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd',
        description: 'URL encoded path traversal',
        riskLevel: 'high'
      }
    ]
  };

  async scanUrl(url: string, vulnerabilityTypes: string[]): Promise<ScanResult[]> {
    const results: ScanResult[] = [];

    for (const vulnType of vulnerabilityTypes) {
      if (this.payloads[vulnType]) {
        for (const payload of this.payloads[vulnType]) {
          const result = await this.testPayload(url, payload);
          results.push(result);
        }
      }
    }

    return results;
  }

  private async testPayload(url: string, payload: ScanPayload): Promise<ScanResult> {
    try {
      // Parse URL to test different parameters
      const urlObj = new URL(url);
      const testUrls = this.generateTestUrls(urlObj, payload);

      for (const testUrlObj of testUrls) {
        const result = await this.performRequest(testUrlObj.url, payload);
        if (result.vulnerable) {
          return result;
        }
      }

      // Return negative result
      return {
        url,
        payload,
        vulnerable: false,
        confidence: 0,
        timestamp: Date.now()
      };

    } catch (error) {
      return {
        url,
        payload,
        vulnerable: false,
        confidence: 0,
        timestamp: Date.now()
      };
    }
  }

  private generateTestUrls(urlObj: URL, payload: ScanPayload): { url: string; parameter?: string }[] {
    const testUrls: { url: string; parameter?: string }[] = [];

    // Test query parameters
    if (urlObj.search) {
      const params = new URLSearchParams(urlObj.search);
      const paramEntries = Array.from(params.entries());
      for (const [key, value] of paramEntries) {
        const testParams = new URLSearchParams(params);
        testParams.set(key, payload.payload);
        testUrls.push({
          url: `${urlObj.origin}${urlObj.pathname}?${testParams.toString()}`,
          parameter: key
        });
      }
    }

    // Test common parameter names
    const commonParams = ['id', 'search', 'q', 'query', 'name', 'user', 'file', 'page'];
    for (const param of commonParams) {
      const testParams = new URLSearchParams();
      testParams.set(param, payload.payload);
      testUrls.push({
        url: `${urlObj.origin}${urlObj.pathname}?${testParams.toString()}`,
        parameter: param
      });
    }

    return testUrls;
  }

  private async performRequest(testUrl: string, payload: ScanPayload): Promise<ScanResult> {
    try {
      // For security reasons, we can't make arbitrary requests from browser
      // In a real implementation, this would be handled by the backend
      // For now, we'll simulate the detection logic

      const vulnerable = this.simulateVulnerabilityDetection(testUrl, payload);
      const confidence = vulnerable ? Math.random() * 0.3 + 0.7 : Math.random() * 0.3; // 70-100% for vulnerable, 0-30% for safe

      return {
        url: testUrl,
        parameter: new URL(testUrl).searchParams.keys().next().value,
        payload,
        vulnerable,
        confidence,
        timestamp: Date.now(),
        response: vulnerable ? {
          status: 200,
          headers: { 'content-type': 'text/html' },
          body: `Response containing: ${payload.payload}`
        } : undefined
      };
    } catch (error) {
      return {
        url: testUrl,
        payload,
        vulnerable: false,
        confidence: 0,
        timestamp: Date.now()
      };
    }
  }

  private simulateVulnerabilityDetection(url: string, payload: ScanPayload): boolean {
    // Simulate vulnerability detection based on payload type and URL patterns
    const random = Math.random();
    
    switch (payload.type) {
      case 'xss':
        // Higher chance in search/query parameters
        return (url.includes('search') || url.includes('query')) ? random < 0.4 : random < 0.2;
      
      case 'sqli':
        // Higher chance in login/admin endpoints
        return (url.includes('login') || url.includes('admin') || url.includes('auth')) ? random < 0.3 : random < 0.15;
      
      case 'directory_traversal':
        // Higher chance in file/download endpoints
        return (url.includes('file') || url.includes('download') || url.includes('view')) ? random < 0.25 : random < 0.1;
      
      case 'csrf':
        // CSRF detection would be different - checking for token presence
        return random < 0.3;
      
      default:
        return random < 0.1;
    }
  }

  getPayloadsForType(type: string): ScanPayload[] {
    return this.payloads[type] || [];
  }

  getAllPayloads(): ScanPayload[] {
    return Object.values(this.payloads).flat();
  }

  validatePayload(payload: string, type: string): boolean {
    const typePayloads = this.payloads[type];
    return typePayloads ? typePayloads.some(p => p.payload === payload) : false;
  }
}

// Export singleton instance
export const scannerEngine = new ScannerEngine();

// Utility functions for vulnerability analysis
export function analyzeResponse(response: string, payload: ScanPayload): {
  reflected: boolean;
  executed: boolean;
  confidence: number;
} {
  const reflected = response.includes(payload.payload);
  let executed = false;
  let confidence = 0;

  switch (payload.type) {
    case 'xss':
      executed = response.includes('<script>') && !response.includes('&lt;script&gt;');
      confidence = executed ? 0.9 : (reflected ? 0.6 : 0.1);
      break;
    
    case 'sqli':
      executed = response.includes('SQL') || response.includes('syntax error') || response.includes('mysql_');
      confidence = executed ? 0.95 : (reflected ? 0.7 : 0.1);
      break;
    
    default:
      confidence = reflected ? 0.5 : 0.1;
  }

  return { reflected, executed, confidence };
}

export function generateProofOfConcept(scanResult: ScanResult): string {
  const { url, payload, parameter } = scanResult;
  
  switch (payload.type) {
    case 'xss':
      return `${url}${parameter ? `?${parameter}=${encodeURIComponent(payload.payload)}` : ''}`;
    
    case 'sqli':
      return `${url}${parameter ? `?${parameter}=${encodeURIComponent(payload.payload)}` : ''}`;
    
    case 'directory_traversal':
      return `${url}${parameter ? `?${parameter}=${encodeURIComponent(payload.payload)}` : ''}`;
    
    default:
      return url;
  }
}
