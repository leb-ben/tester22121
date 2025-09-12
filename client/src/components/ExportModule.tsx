import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { exportToCSV, exportToHTML, sanitizeReportData } from "@/lib/export-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface ExportConfig {
  title: string;
  clientCode: string;
  severityFilter: string;
  formats: {
    pdf: boolean;
    json: boolean;
    csv: boolean;
    html: boolean;
  };
  sanitization: {
    replaceSensitiveData: boolean;
    anonymizeCredentials: boolean;
    redactIpAddresses: boolean;
  };
}

export function ExportModule() {
  const { toast } = useToast();
  const [selectedSessionId] = useState('mock-session-id'); // In real app, this would come from session selection
  
  const [config, setConfig] = useState<ExportConfig>({
    title: "Red Team Assessment Report",
    clientCode: "CLIENT-2024-001",
    severityFilter: "all",
    formats: {
      pdf: true,
      json: true,
      csv: false,
      html: false
    },
    sanitization: {
      replaceSensitiveData: true,
      anonymizeCredentials: true,
      redactIpAddresses: false
    }
  });

  const [exportProgress, setExportProgress] = useState<string>("");

  const generateReportMutation = useMutation({
    mutationFn: async (format: string) => {
      setExportProgress(`Generating ${format.toUpperCase()} report...`);
      
      const response = await apiRequest('POST', '/api/export/report', {
        sessionId: selectedSessionId,
        format,
        options: {
          title: config.title,
          clientCode: config.clientCode,
          severityFilter: config.severityFilter,
          sanitizeData: config.sanitization.replaceSensitiveData
        }
      });
      
      return { format, data: await response.json() };
    },
    onSuccess: ({ format, data }) => {
      // Create and download the file
      let blob: Blob;
      let filename: string;
      let mimeType: string;

      switch (format) {
        case 'json':
          blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          filename = `security-report-${Date.now()}.json`;
          mimeType = 'application/json';
          break;
        case 'csv':
          const csvData = exportToCSV(data);
          blob = new Blob([csvData], { type: 'text/csv' });
          filename = `security-report-${Date.now()}.csv`;
          mimeType = 'text/csv';
          break;
        case 'html':
          const htmlData = exportToHTML(data);
          blob = new Blob([htmlData], { type: 'text/html' });
          filename = `security-report-${Date.now()}.html`;
          mimeType = 'text/html';
          break;
        default:
          throw new Error(`Unsupported format: ${format}`);
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      setExportProgress("");
      toast({
        title: "Export Completed",
        description: `${format.toUpperCase()} report has been downloaded`,
      });
    },
    onError: (error: any) => {
      setExportProgress("");
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateCompletePackage = async () => {
    const enabledFormats = Object.entries(config.formats)
      .filter(([_, enabled]) => enabled)
      .map(([format, _]) => format);

    for (const format of enabledFormats) {
      await generateReportMutation.mutateAsync(format);
      // Small delay between exports
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  };

  const updateFormat = (format: keyof ExportConfig['formats'], enabled: boolean) => {
    setConfig(prev => ({
      ...prev,
      formats: { ...prev.formats, [format]: enabled }
    }));
  };

  const updateSanitization = (option: keyof ExportConfig['sanitization'], enabled: boolean) => {
    setConfig(prev => ({
      ...prev,
      sanitization: { ...prev.sanitization, [option]: enabled }
    }));
  };

  return (
    <div className="h-full grid grid-cols-2 gap-6 p-4">
      {/* Left Panel - Export Configuration */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Export & Purple Team Handoff</h3>

        {/* Export Configuration */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm">Export Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="reportTitle">Report Title</Label>
              <Input
                id="reportTitle"
                value={config.title}
                onChange={(e) => setConfig(prev => ({ ...prev, title: e.target.value }))}
                data-testid="input-report-title"
              />
            </div>
            <div>
              <Label htmlFor="clientCode">Client Code</Label>
              <Input
                id="clientCode"
                value={config.clientCode}
                onChange={(e) => setConfig(prev => ({ ...prev, clientCode: e.target.value }))}
                placeholder="CLIENT-2024-001"
                data-testid="input-client-code"
              />
            </div>
            <div>
              <Label htmlFor="severityFilter">Severity Filter</Label>
              <Select 
                value={config.severityFilter} 
                onValueChange={(value) => setConfig(prev => ({ ...prev, severityFilter: value }))}
              >
                <SelectTrigger data-testid="select-severity-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Vulnerabilities</SelectItem>
                  <SelectItem value="critical_high">Critical & High Only</SelectItem>
                  <SelectItem value="medium_above">Medium & Above</SelectItem>
                  <SelectItem value="custom">Custom Selection</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Format Selection */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm">Export Formats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.formats.pdf}
                onCheckedChange={(checked) => updateFormat('pdf', !!checked)}
                data-testid="checkbox-format-pdf"
              />
              <Label className="text-sm">Comprehensive PDF Report</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.formats.json}
                onCheckedChange={(checked) => updateFormat('json', !!checked)}
                data-testid="checkbox-format-json"
              />
              <Label className="text-sm">JSON Data Export</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.formats.csv}
                onCheckedChange={(checked) => updateFormat('csv', !!checked)}
                data-testid="checkbox-format-csv"
              />
              <Label className="text-sm">CSV Vulnerability List</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.formats.html}
                onCheckedChange={(checked) => updateFormat('html', !!checked)}
                data-testid="checkbox-format-html"
              />
              <Label className="text-sm">HTML Interactive Report</Label>
            </div>
          </CardContent>
        </Card>

        {/* Data Sanitization */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm">Data Sanitization</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.sanitization.replaceSensitiveData}
                onCheckedChange={(checked) => updateSanitization('replaceSensitiveData', !!checked)}
                data-testid="checkbox-sanitize-sensitive"
              />
              <Label className="text-sm">Replace sensitive data with dummy values</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.sanitization.anonymizeCredentials}
                onCheckedChange={(checked) => updateSanitization('anonymizeCredentials', !!checked)}
                data-testid="checkbox-anonymize-credentials"
              />
              <Label className="text-sm">Anonymize user credentials</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.sanitization.redactIpAddresses}
                onCheckedChange={(checked) => updateSanitization('redactIpAddresses', !!checked)}
                data-testid="checkbox-redact-ips"
              />
              <Label className="text-sm">Redact IP addresses</Label>
            </div>
          </CardContent>
        </Card>

        {/* Export Actions */}
        <div className="space-y-3">
          <Button
            className="w-full bg-gradient-to-r from-primary to-secondary text-primary-foreground"
            onClick={generateCompletePackage}
            disabled={generateReportMutation.isPending}
            data-testid="button-generate-complete-package"
          >
            <i className="fas fa-file-export mr-2"></i>
            {generateReportMutation.isPending ? 'Generating...' : 'Generate Complete Report Package'}
          </Button>
          <Button
            className="w-full bg-accent text-accent-foreground"
            onClick={() => generateReportMutation.mutate('json')}
            disabled={generateReportMutation.isPending}
            data-testid="button-quick-export"
          >
            <i className="fas fa-rocket mr-2"></i>
            Quick Export (JSON + PDF)
          </Button>
        </div>

        {exportProgress && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center space-x-2">
              <i className="fas fa-spinner fa-spin text-primary"></i>
              <span className="text-sm">{exportProgress}</span>
            </div>
          </div>
        )}
      </div>

      {/* Right Panel - Export Preview */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Export Preview</h3>
        <Card className="h-[calc(100vh-200px)]">
          <CardContent className="p-4 h-full overflow-y-auto">
            <div className="space-y-4" data-testid="export-preview">
              {/* Report Header Preview */}
              <Card className="border border-border">
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm mb-2">Report Header</h4>
                  <div className="text-xs font-mono space-y-1">
                    <div>Title: {config.title}</div>
                    <div>Client: {config.clientCode}</div>
                    <div>Date: {new Date().toLocaleDateString()}</div>
                    <div>Scope: example.com</div>
                    <div>Tester: Red Team Unit</div>
                  </div>
                </CardContent>
              </Card>

              {/* Executive Summary Preview */}
              <Card className="border border-border">
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm mb-2">Executive Summary</h4>
                  <div className="text-xs text-muted-foreground">
                    A comprehensive security assessment identified multiple vulnerabilities across the target application, 
                    including critical and high-severity issues requiring immediate attention...
                  </div>
                </CardContent>
              </Card>

              {/* Sample Vulnerability Entry */}
              <Card className="border border-border">
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm mb-2">Sample Vulnerability (Sanitized)</h4>
                  <div className="bg-muted/50 p-2 rounded text-xs font-mono">
                    {`{
  "id": "VULN-001",
  "severity": "Critical",
  "type": "SQL Injection",
  "location": "/api/v1/auth/login",
  "parameter": "username",
  "poc": "dummy_user' OR '1'='1' --",
  "impact": "Database disclosure",
  "remediation": "Use parameterized queries"
}`}
                  </div>
                </CardContent>
              </Card>

              {/* Data Sanitization Example */}
              <Card className="border border-border">
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm mb-2">Data Sanitization Applied</h4>
                  <div className="text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Original:</span>
                      <span className="font-mono">admin@company.com</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sanitized:</span>
                      <span className="font-mono text-primary">dummy_admin@example.com</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Purple Team Handoff Checklist */}
              <Card className="border border-border">
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm mb-2">Purple Team Handoff Checklist</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-check-circle text-green-400"></i>
                      <span>Vulnerability data sanitized</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-check-circle text-green-400"></i>
                      <span>Proof-of-concepts included</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-check-circle text-green-400"></i>
                      <span>Remediation guidance provided</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-check-circle text-green-400"></i>
                      <span>OWASP/CWE mappings included</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Export Status */}
              {Object.values(config.formats).some(Boolean) && (
                <Card className="border border-primary/30 bg-primary/10">
                  <CardContent className="p-3">
                    <h4 className="font-medium text-sm mb-2 text-primary">Export Ready</h4>
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(config.formats)
                        .filter(([_, enabled]) => enabled)
                        .map(([format, _]) => (
                          <Badge key={format} variant="outline" className="text-xs">
                            {format.toUpperCase()}
                          </Badge>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
