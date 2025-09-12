import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { useSession } from "@/contexts/SessionContext";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface AutomationStats {
  sessions: number;
  queueItems: number;
  completedTasks: number;
  failedTasks: number;
}

interface AutomationConfig {
  targetUrls: string;
  concurrentSessions: number;
  pageTimeout: number;
  enabledScripts: {
    formFuzzing: boolean;
    authTesting: boolean;
    cookieManipulation: boolean;
    sessionManagement: boolean;
  };
}

interface LogEntry {
  timestamp: string;
  session: string;
  message: string;
  level: 'info' | 'warning' | 'error' | 'success';
}

export function BrowserAutomation() {
  const { toast } = useToast();
  const { currentSessionId } = useSession();
  
  const [stats, setStats] = useState<AutomationStats>({
    sessions: 0,
    queueItems: 0,
    completedTasks: 0,
    failedTasks: 0
  });

  const [config, setConfig] = useState<AutomationConfig>({
    targetUrls: "https://example.com/login\nhttps://example.com/search\nhttps://example.com/admin",
    concurrentSessions: 3,
    pageTimeout: 30,
    enabledScripts: {
      formFuzzing: true,
      authTesting: false,
      cookieManipulation: true,
      sessionManagement: false
    }
  });

  const [automationLog, setAutomationLog] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // WebSocket for real-time updates
  const { lastMessage } = useWebSocket('/ws');

  const addLogEntry = (level: LogEntry['level'], session: string, message: string) => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      session,
      message,
      level
    };
    setAutomationLog(prev => [entry, ...prev.slice(0, 49)]);
  };

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage) return;
    
    try {
      const data = JSON.parse(lastMessage.data);
      
      switch (data.type) {
        case 'automation_started':
          setIsRunning(true);
          addLogEntry('info', 'SYSTEM', 'Browser automation started');
          break;
        case 'automation_task_started':
          addLogEntry('info', data.task.id.slice(-8).toUpperCase(), 
            `Starting ${data.task.type} on ${data.task.url}`);
          setStats(prev => ({ ...prev, sessions: prev.sessions + 1 }));
          break;
        case 'automation_task_completed':
          addLogEntry('success', data.task.id.slice(-8).toUpperCase(), 
            `Completed ${data.task.type}`);
          setStats(prev => ({ ...prev, completedTasks: prev.completedTasks + 1 }));
          break;
        case 'automation_task_failed':
          addLogEntry('error', data.task.id.slice(-8).toUpperCase(), 
            `Failed: ${data.error}`);
          setStats(prev => ({ ...prev, failedTasks: prev.failedTasks + 1 }));
          break;
        case 'automation_completed':
          setIsRunning(false);
          addLogEntry('success', 'SYSTEM', 'All automation tasks completed');
          toast({
            title: "Automation Completed",
            description: "All browser automation tasks have finished",
          });
          break;
        case 'automation_error':
          setIsRunning(false);
          addLogEntry('error', 'SYSTEM', `Automation failed: ${data.error}`);
          toast({
            title: "Automation Failed",
            description: data.error,
            variant: "destructive",
          });
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }, [lastMessage, toast]);

  const startAutomationMutation = useMutation({
    mutationFn: async () => {
      const urls = config.targetUrls.split('\n').filter(url => url.trim());
      const tasks = urls.flatMap(url => {
        const tasksForUrl = [];
        if (config.enabledScripts.formFuzzing) {
          tasksForUrl.push({ type: 'form_fuzzing', url });
        }
        if (config.enabledScripts.authTesting) {
          tasksForUrl.push({ type: 'auth_testing', url });
        }
        if (config.enabledScripts.cookieManipulation) {
          tasksForUrl.push({ type: 'cookie_manipulation', url });
        }
        if (config.enabledScripts.sessionManagement) {
          tasksForUrl.push({ type: 'session_management', url });
        }
        return tasksForUrl;
      });

      if (!currentSessionId) {
        throw new Error('No active session. Please start a scan first.');
      }
      const response = await apiRequest('POST', '/api/automation/start', {
        sessionId: currentSessionId,
        tasks
      });
      return response.json();
    },
    onSuccess: () => {
      setStats(prev => ({ ...prev, queueItems: config.targetUrls.split('\n').length }));
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Start Automation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const stopAutomation = () => {
    setIsRunning(false);
    addLogEntry('warning', 'SYSTEM', 'Automation stopped by user');
    toast({
      title: "Automation Stopped",
      description: "Browser automation has been stopped",
    });
  };

  const updateScriptEnabled = (script: keyof AutomationConfig['enabledScripts'], enabled: boolean) => {
    setConfig(prev => ({
      ...prev,
      enabledScripts: { ...prev.enabledScripts, [script]: enabled }
    }));
  };

  const getLogLevelColor = (level: LogEntry['level']) => {
    const colors = {
      info: 'text-primary',
      warning: 'text-yellow-400',
      error: 'text-destructive',
      success: 'text-green-400'
    };
    return colors[level];
  };

  return (
    <div className="h-full grid grid-cols-2 gap-6 p-4">
      {/* Left Panel - Automation Controls */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Browser Automation & Batch Testing</h3>

        {/* Automation Status */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              Automation Status
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  onClick={() => startAutomationMutation.mutate()}
                  disabled={startAutomationMutation.isPending || isRunning}
                  data-testid="button-start-automation"
                >
                  <i className="fas fa-play mr-1"></i>
                  Start
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={stopAutomation}
                  disabled={!isRunning}
                  data-testid="button-stop-automation"
                >
                  <i className="fas fa-stop mr-1"></i>
                  Stop
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Active Sessions</span>
                <div className="font-mono font-medium" data-testid="text-active-sessions">
                  {stats.sessions}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Queue Items</span>
                <div className="font-mono font-medium" data-testid="text-queue-items">
                  {stats.queueItems}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Completed</span>
                <div className="font-mono font-medium text-green-400" data-testid="text-completed-tasks">
                  {stats.completedTasks}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Failed</span>
                <div className="font-mono font-medium text-destructive" data-testid="text-failed-tasks">
                  {stats.failedTasks}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Batch Configuration */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm">Batch Test Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="targetUrls">Target URLs (one per line)</Label>
              <Textarea
                id="targetUrls"
                className="font-mono text-sm h-24"
                value={config.targetUrls}
                onChange={(e) => setConfig(prev => ({ ...prev, targetUrls: e.target.value }))}
                placeholder="https://example.com/login&#10;https://example.com/search&#10;https://example.com/admin"
                data-testid="textarea-target-urls"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="concurrentSessions">Concurrent Sessions</Label>
                <Input
                  id="concurrentSessions"
                  type="number"
                  min={1}
                  max={10}
                  value={config.concurrentSessions}
                  onChange={(e) => setConfig(prev => ({ ...prev, concurrentSessions: parseInt(e.target.value) }))}
                  data-testid="input-concurrent-sessions"
                />
              </div>
              <div>
                <Label htmlFor="pageTimeout">Page Timeout (s)</Label>
                <Input
                  id="pageTimeout"
                  type="number"
                  min={5}
                  value={config.pageTimeout}
                  onChange={(e) => setConfig(prev => ({ ...prev, pageTimeout: parseInt(e.target.value) }))}
                  data-testid="input-page-timeout"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Automation Scripts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Automation Scripts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.enabledScripts.formFuzzing}
                onCheckedChange={(checked) => updateScriptEnabled('formFuzzing', !!checked)}
                data-testid="checkbox-form-fuzzing"
              />
              <Label className="text-sm">Form Fuzzing</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.enabledScripts.authTesting}
                onCheckedChange={(checked) => updateScriptEnabled('authTesting', !!checked)}
                data-testid="checkbox-auth-testing"
              />
              <Label className="text-sm">Authentication Testing</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.enabledScripts.cookieManipulation}
                onCheckedChange={(checked) => updateScriptEnabled('cookieManipulation', !!checked)}
                data-testid="checkbox-cookie-manipulation"
              />
              <Label className="text-sm">Cookie Manipulation</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={config.enabledScripts.sessionManagement}
                onCheckedChange={(checked) => updateScriptEnabled('sessionManagement', !!checked)}
                data-testid="checkbox-session-management"
              />
              <Label className="text-sm">Session Management</Label>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Automation Log */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Automation Activity Log</h3>
        <Card className="h-[calc(100vh-150px)]">
          <CardContent className="p-4 h-full overflow-y-auto">
            <div className="space-y-2 text-sm font-mono" data-testid="automation-log">
              {automationLog.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <i className="fas fa-robot text-3xl mb-4"></i>
                  <p>Activity log is empty</p>
                  <p className="text-xs">Start automation to see live updates</p>
                </div>
              ) : (
                automationLog.map((entry, index) => (
                  <div key={index} className="flex items-start space-x-2 p-2 hover:bg-muted rounded">
                    <span className="text-green-400 min-w-0">
                      [{entry.timestamp}]
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {entry.session}
                    </Badge>
                    <span className={getLogLevelColor(entry.level)}>
                      {entry.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
