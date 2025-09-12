import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { useSession } from "@/contexts/SessionContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { Vulnerability, VulnerabilityMetrics } from "@shared/schema";

interface VulnerabilityWithDetails extends Vulnerability {
  timeAgo?: string;
}

export function ResultsDashboard() {
  const { toast } = useToast();
  const { currentSessionId, currentSession, sessions } = useSession();

  // Fetch vulnerability metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery<VulnerabilityMetrics>({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch vulnerabilities for the current session
  const { data: vulnerabilities = [], isLoading: vulnLoading } = useQuery<VulnerabilityWithDetails[]>({
    queryKey: ['/api/scan', currentSessionId, 'vulnerabilities'],
    queryFn: async () => {
      if (!currentSessionId) return [];
      const response = await fetch(`/api/scan/${currentSessionId}/vulnerabilities`);
      if (!response.ok) throw new Error('Failed to fetch vulnerabilities');
      return response.json();
    },
    enabled: !!currentSessionId,
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // WebSocket for real-time updates
  const { lastMessage } = useWebSocket('/ws');

  // Handle real-time vulnerability updates
  useEffect(() => {
    if (!lastMessage) return;
    
    try {
      const data = JSON.parse(lastMessage.data);
      if (data.type === 'vulnerability_found') {
        // Invalidate and refetch vulnerabilities
        queryClient.invalidateQueries({ queryKey: ['/api/scan', currentSessionId, 'vulnerabilities'] });
        
        toast({
          title: "New Vulnerability Detected",
          description: `${data.vulnerability.severity.toUpperCase()}: ${data.vulnerability.type}`,
          variant: data.vulnerability.severity === 'critical' ? 'destructive' : 'default',
        });
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }, [lastMessage, currentSessionId, toast]);

  const getSeverityColor = (severity: string) => {
    const colors = {
      critical: 'bg-red-600 text-white hover:bg-red-700',
      high: 'bg-orange-500 text-white hover:bg-orange-600',
      medium: 'bg-yellow-500 text-black hover:bg-yellow-600',
      low: 'bg-green-500 text-black hover:bg-green-600'
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-500 text-white';
  };

  const getSeverityBorderColor = (severity: string) => {
    const colors = {
      critical: 'border-l-red-600',
      high: 'border-l-orange-500',
      medium: 'border-l-yellow-500',
      low: 'border-l-green-500'
    };
    return colors[severity as keyof typeof colors] || 'border-l-gray-500';
  };

  const getOwaspDescription = (category: string) => {
    const descriptions: Record<string, string> = {
      'A01': 'Broken Access Control',
      'A03': 'Injection',
      'A07': 'Cross-Site Scripting',
      'A08': 'Insecure Deserialization',
      'A10': 'Server-Side Request Forgery'
    };
    return descriptions[category] || 'Unknown OWASP Category';
  };

  const generateQuickReport = async () => {
    try {
      if (!currentSessionId) {
        throw new Error('No active session to export');
      }
      const response = await apiRequest('POST', '/api/export/report', {
        sessionId: currentSessionId,
        format: 'json',
        options: {
          title: 'Quick Security Report',
          sanitizeData: true
        }
      });
      const reportData = await response.json();
      
      // Create and download the report
      const blob = new Blob([JSON.stringify(reportData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `security-report-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: "Report Generated",
        description: "Security report has been downloaded",
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (metricsLoading || vulnLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-2xl mb-4"></i>
          <p>Loading vulnerability data...</p>
        </div>
      </div>
    );
  }

  // Show "no session" state if there's no active session
  if (!currentSessionId) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-exclamation-triangle text-4xl text-muted-foreground mb-4"></i>
          <h3 className="text-lg font-semibold mb-2">No Active Session</h3>
          <p className="text-muted-foreground mb-4">
            Start a vulnerability scan to view results and analysis
          </p>
          <p className="text-sm text-muted-foreground">
            Go to the <strong>Vulnerability Scanner</strong> tab to begin
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-4 overflow-y-auto">
      <div className="grid grid-cols-3 gap-6 h-full">
        {/* Session Info */}
        <div className="col-span-3 mb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Vulnerability Results</h3>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <i className="fas fa-server"></i>
              <span>Session: {currentSessionId?.slice(0, 8)}...</span>
              {currentSession && (
                <>
                  <span>•</span>
                  <span>{currentSession.domain}</span>
                  <span>•</span>
                  <Badge variant="outline" className="text-xs">
                    {currentSession.status}
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Vulnerability Summary */}
        <div className="col-span-3 mb-6">
          <h4 className="text-md font-medium mb-4">Summary</h4>
          <div className="grid grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-red-600/20 to-red-600/10 border border-red-600/30">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-red-400" data-testid="text-critical-count">
                  {metrics?.critical || 0}
                </div>
                <div className="text-sm text-red-400/80">Critical</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-orange-500/20 to-orange-500/10 border border-orange-500/30">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-orange-400" data-testid="text-high-count">
                  {metrics?.high || 0}
                </div>
                <div className="text-sm text-orange-400/80">High</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-yellow-500/20 to-yellow-500/10 border border-yellow-500/30">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-yellow-400" data-testid="text-medium-count">
                  {metrics?.medium || 0}
                </div>
                <div className="text-sm text-yellow-400/80">Medium</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-green-500/20 to-green-500/10 border border-green-500/30">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-green-400" data-testid="text-low-count">
                  {metrics?.low || 0}
                </div>
                <div className="text-sm text-green-400/80">Low</div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Vulnerability List */}
        <div className="col-span-2">
          <h3 className="text-lg font-semibold mb-4">Detailed Vulnerabilities</h3>
          <div className="space-y-3 h-[calc(100vh-350px)] overflow-y-auto" data-testid="vulnerability-list">
            {vulnerabilities.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <i className="fas fa-shield-alt text-3xl mb-4"></i>
                <p>No vulnerabilities detected</p>
                <p className="text-sm">Start a scan to identify security issues</p>
              </div>
            ) : (
              vulnerabilities.map((vuln) => (
                <Card key={vuln.id} className={`${getSeverityBorderColor(vuln.severity)} border-l-4`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <Badge className={getSeverityColor(vuln.severity)}>
                          {vuln.severity.toUpperCase()}
                        </Badge>
                        <h4 className="font-medium" data-testid={`vulnerability-title-${vuln.id}`}>
                          {vuln.type.replace('_', ' ').toUpperCase()}
                        </h4>
                      </div>
                      <Button variant="outline" size="sm" data-testid={`button-view-details-${vuln.id}`}>
                        View Details
                      </Button>
                    </div>
                    <div className="text-sm text-muted-foreground mb-3">
                      <div><strong>Location:</strong> {vuln.location}</div>
                      {vuln.parameter && <div><strong>Parameter:</strong> {vuln.parameter}</div>}
                      <div><strong>Impact:</strong> {vuln.impact}</div>
                    </div>
                    {vuln.proofOfConcept && (
                      <div className="bg-muted/50 p-3 rounded mb-3 font-mono text-xs">
                        <div className="text-muted-foreground mb-1">Proof of Concept:</div>
                        {vuln.proofOfConcept}
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex space-x-2">
                        {vuln.owaspCategory && (
                          <Badge variant="outline">{vuln.owaspCategory}</Badge>
                        )}
                        {vuln.cweId && (
                          <Badge variant="outline">{vuln.cweId}</Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <i className="fas fa-clock mr-1"></i>
                        {vuln.discoveredAt ? new Date(vuln.discoveredAt).toLocaleString() : 'Recently discovered'}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Attack Surface Analysis */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Attack Surface Analysis</h3>
          <div className="space-y-4">
            {/* OWASP Top 10 Coverage */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">OWASP Top 10 Coverage</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm" data-testid="owasp-coverage">
                  {vulnerabilities.length === 0 ? (
                    <div className="text-muted-foreground text-center py-4">
                      No OWASP data available
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span>A01 - Broken Access Control</span>
                        <span className="text-red-400 font-medium">
                          {vulnerabilities.filter(v => v.owaspCategory === 'A01').length} issues
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>A03 - Injection</span>
                        <span className="text-red-400 font-medium">
                          {vulnerabilities.filter(v => v.owaspCategory === 'A03').length} issues
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>A07 - XSS</span>
                        <span className="text-orange-400 font-medium">
                          {vulnerabilities.filter(v => v.owaspCategory === 'A07').length} issues
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Remediation Priority */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Remediation Priority</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(metrics?.critical || 0) > 0 && (
                    <div className="p-3 bg-red-600/20 border border-red-600/30 rounded">
                      <div className="text-sm font-medium text-red-400">Immediate Action Required</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {metrics?.critical} critical vulnerabilities need immediate attention
                      </div>
                    </div>
                  )}
                  {(metrics?.high || 0) > 0 && (
                    <div className="p-3 bg-orange-500/20 border border-orange-500/30 rounded">
                      <div className="text-sm font-medium text-orange-400">Within 48 Hours</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {metrics?.high} high-severity vulnerabilities require urgent fixes
                      </div>
                    </div>
                  )}
                  {(metrics?.medium || 0) > 0 && (
                    <div className="p-3 bg-yellow-500/20 border border-yellow-500/30 rounded">
                      <div className="text-sm font-medium text-yellow-400">Next Sprint</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {metrics?.medium} medium-severity issues for next development cycle
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button 
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={generateQuickReport}
                    data-testid="button-generate-pdf"
                  >
                    <i className="fas fa-file-pdf mr-2"></i>Generate PDF Report
                  </Button>
                  <Button 
                    className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
                    onClick={generateQuickReport}
                    data-testid="button-export-json"
                  >
                    <i className="fas fa-download mr-2"></i>Export JSON Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
