import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { useSession } from "@/contexts/SessionContext";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface DiscoveryStats {
  urlsFound: number;
  shadowDoms: number;
  jsResources: number;
  uniqueGlobals: number;
}

interface DiscoveryResult {
  id: string;
  type: string;
  path: string;
  discoveredAt: string;
  metadata?: any;
}

export function SiteDiscovery() {
  const { toast } = useToast();
  const { currentSessionId } = useSession();
  const [stats, setStats] = useState<DiscoveryStats>({
    urlsFound: 0,
    shadowDoms: 0,
    jsResources: 0,
    uniqueGlobals: 0
  });

  const [options, setOptions] = useState({
    enumerateDOM: true,
    discoverShadow: true,
    extractJS: false,
    analyzeGlobals: false
  });

  const [recentDiscoveries, setRecentDiscoveries] = useState<DiscoveryResult[]>([]);
  const [siteTree, setSiteTree] = useState<any>({});
  const [isDiscovering, setIsDiscovering] = useState(false);

  // WebSocket for real-time updates
  const { lastMessage } = useWebSocket('/ws');

  const updateStats = (type: string) => {
    setStats(prev => {
      const updated = { ...prev };
      switch (type) {
        case 'url':
          updated.urlsFound++;
          break;
        case 'shadow_dom':
          updated.shadowDoms++;
          break;
        case 'js_resource':
          updated.jsResources++;
          break;
        case 'global_var':
          updated.uniqueGlobals++;
          break;
      }
      return updated;
    });
  };

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage) return;
    
    try {
      const data = JSON.parse(lastMessage.data);
      
      switch (data.type) {
        case 'discovery_started':
          setIsDiscovering(true);
          toast({
            title: "Discovery Started",
            description: "Site structure discovery in progress...",
          });
          break;
        case 'discovery_found':
          setRecentDiscoveries(prev => [data.result, ...prev.slice(0, 9)]);
          updateStats(data.result.type);
          break;
        case 'discovery_completed':
          setIsDiscovering(false);
          toast({
            title: "Discovery Completed",
            description: "Site structure analysis finished",
          });
          break;
        case 'discovery_error':
          setIsDiscovering(false);
          toast({
            title: "Discovery Failed",
            description: data.error,
            variant: "destructive",
          });
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }, [lastMessage, toast]);

  const startDiscoveryMutation = useMutation({
    mutationFn: async () => {
      if (!currentSessionId) {
        throw new Error('No active session. Please start a scan first.');
      }
      const response = await apiRequest('POST', '/api/discovery/start', {
        sessionId: currentSessionId
      });
      return response.json();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Start Discovery",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getIconForType = (type: string) => {
    const icons = {
      url: 'fas fa-link text-primary',
      js_resource: 'fas fa-code text-secondary',
      shadow_dom: 'fas fa-eye-slash text-accent',
      global_var: 'fas fa-cog text-yellow-500'
    };
    return icons[type as keyof typeof icons] || 'fas fa-file text-muted-foreground';
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      url: 'URL',
      js_resource: 'JavaScript',
      shadow_dom: 'Shadow DOM',
      global_var: 'Global Variable'
    };
    return labels[type as keyof typeof labels] || type;
  };

  return (
    <div className="h-full grid grid-cols-2 gap-6 p-4">
      {/* Left Panel - Discovery Tools */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Site Structure Discovery</h3>

        {/* Discovery Status */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              Discovery Status
              <Button
                onClick={() => startDiscoveryMutation.mutate()}
                disabled={startDiscoveryMutation.isPending || isDiscovering}
                size="sm"
                data-testid="button-start-discovery"
              >
                <i className="fas fa-search mr-2"></i>
                {isDiscovering ? 'Discovering...' : 'Start Discovery'}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">URLs Found</span>
                <div className="font-mono font-medium" data-testid="text-urls-found">
                  {stats.urlsFound}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Shadow DOMs</span>
                <div className="font-mono font-medium" data-testid="text-shadow-doms">
                  {stats.shadowDoms}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">JS Resources</span>
                <div className="font-mono font-medium" data-testid="text-js-resources">
                  {stats.jsResources}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Unique Globals</span>
                <div className="font-mono font-medium" data-testid="text-unique-globals">
                  {stats.uniqueGlobals}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Discovery Options */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-sm">Discovery Options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={options.enumerateDOM}
                onCheckedChange={(checked) => setOptions(prev => ({ ...prev, enumerateDOM: !!checked }))}
                data-testid="checkbox-enumerate-dom"
              />
              <Label className="text-sm">Enumerate DOM Elements</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={options.discoverShadow}
                onCheckedChange={(checked) => setOptions(prev => ({ ...prev, discoverShadow: !!checked }))}
                data-testid="checkbox-discover-shadow"
              />
              <Label className="text-sm">Discover Shadow DOMs</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={options.extractJS}
                onCheckedChange={(checked) => setOptions(prev => ({ ...prev, extractJS: !!checked }))}
                data-testid="checkbox-extract-js"
              />
              <Label className="text-sm">Extract JavaScript Resources</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={options.analyzeGlobals}
                onCheckedChange={(checked) => setOptions(prev => ({ ...prev, analyzeGlobals: !!checked }))}
                data-testid="checkbox-analyze-globals"
              />
              <Label className="text-sm">Analyze Global Variables</Label>
            </div>
          </CardContent>
        </Card>

        {/* Recent Discoveries */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Discoveries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm max-h-64 overflow-y-auto" data-testid="recent-discoveries">
              {recentDiscoveries.length === 0 ? (
                <div className="text-center text-muted-foreground py-4">
                  <i className="fas fa-search text-xl mb-2"></i>
                  <p>No discoveries yet</p>
                  <p className="text-xs">Start discovery to see results</p>
                </div>
              ) : (
                recentDiscoveries.map((discovery, index) => (
                  <div key={`${discovery.id}-${index}`} className="flex items-center space-x-2 p-2 hover:bg-muted rounded">
                    <i className={getIconForType(discovery.type)}></i>
                    <span className="font-mono flex-1 truncate">{discovery.path}</span>
                    <Badge variant="outline" className="text-xs">
                      {getTypeLabel(discovery.type)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(discovery.discoveredAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Site Map */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Site Structure Tree</h3>
        <Card className="h-[calc(100vh-200px)]">
          <CardContent className="p-4 h-full overflow-y-auto">
            <div className="font-mono text-sm space-y-1" data-testid="site-tree">
              {recentDiscoveries.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <i className="fas fa-sitemap text-3xl mb-4"></i>
                  <p>Site structure will appear here</p>
                  <p className="text-xs">Start discovery to build the site tree</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-folder text-primary"></i>
                    <span>example.com</span>
                  </div>
                  
                  {/* Dynamically build tree from discoveries */}
                  {recentDiscoveries
                    .filter(d => d.type === 'url')
                    .slice(0, 20)
                    .map((discovery, index) => {
                      try {
                        const url = new URL(discovery.path);
                        const pathParts = url.pathname.split('/').filter(Boolean);
                        return (
                          <div key={index} className="ml-4 space-y-1">
                            {pathParts.map((part, partIndex) => (
                              <div key={partIndex} className={`ml-${partIndex * 4} flex items-center space-x-2`}>
                                <i className="fas fa-file text-muted-foreground"></i>
                                <span>{part}</span>
                                {discovery.metadata?.potentially_sensitive && (
                                  <Badge className="text-xs bg-yellow-500 text-black">SENSITIVE</Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      } catch {
                        return (
                          <div key={index} className="ml-4 flex items-center space-x-2">
                            <i className="fas fa-file text-muted-foreground"></i>
                            <span>{discovery.path}</span>
                          </div>
                        );
                      }
                    })
                  }
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
