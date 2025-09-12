import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { ScanSession, ScanConfiguration } from '@shared/schema';

interface SessionContextType {
  // Current active session
  currentSessionId: string | null;
  currentSession: ScanSession | null;
  
  // All sessions
  sessions: ScanSession[];
  
  // Session management
  createSession: (domain: string, baseUrl: string, configuration: ScanConfiguration) => Promise<string>;
  selectSession: (sessionId: string | null) => void;
  refreshSessions: () => void;
  
  // State
  isCreatingSession: boolean;
  isLoadingSessions: boolean;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

interface SessionProviderProps {
  children: ReactNode;
}

export function SessionProvider({ children }: SessionProviderProps) {
  const { toast } = useToast();
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Fetch all sessions
  const { data: sessions = [], isLoading: isLoadingSessions, refetch: refreshSessions } = useQuery<ScanSession[]>({
    queryKey: ['/api/sessions'],
    queryFn: async () => {
      // For now we'll get sessions by fetching the dashboard metrics and extracting session info
      // In a real implementation, we'd have a dedicated endpoint for listing sessions
      const allSessions = await queryClient.fetchQuery({
        queryKey: ['/api/dashboard/metrics'],
        queryFn: async () => {
          const response = await fetch('/api/dashboard/metrics');
          if (!response.ok) throw new Error('Failed to fetch sessions');
          return response.json();
        }
      });
      
      // Return empty array for now since the current API doesn't return session list
      // We'll create sessions on-demand
      return [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Get current session details
  const { data: currentSession } = useQuery<ScanSession | null>({
    queryKey: ['/api/scan', currentSessionId],
    queryFn: async () => {
      if (!currentSessionId) return null;
      const response = await fetch(`/api/scan/${currentSessionId}`);
      if (!response.ok) throw new Error('Failed to fetch session');
      return response.json();
    },
    enabled: !!currentSessionId,
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: async ({ domain, baseUrl, configuration }: { domain: string; baseUrl: string; configuration: ScanConfiguration }) => {
      const response = await apiRequest('POST', '/api/scan/start', {
        baseUrl,
        scope: configuration.scope,
        modules: configuration.modules,
        crawlDepth: configuration.crawlDepth,
        requestDelay: configuration.requestDelay,
        followRedirects: configuration.followRedirects,
        generatePoc: configuration.generatePoc
      });
      return response.json();
    },
    onSuccess: (data) => {
      const sessionId = data.sessionId;
      setCurrentSessionId(sessionId);
      refreshSessions();
      toast({
        title: "Session Created",
        description: `New scan session started: ${sessionId.slice(0, 8)}...`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Create Session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createSession = async (domain: string, baseUrl: string, configuration: ScanConfiguration): Promise<string> => {
    const result = await createSessionMutation.mutateAsync({ domain, baseUrl, configuration });
    return result.sessionId;
  };

  const selectSession = (sessionId: string | null) => {
    setCurrentSessionId(sessionId);
  };

  // Auto-select first session if none is selected
  useEffect(() => {
    if (!currentSessionId && sessions.length > 0) {
      setCurrentSessionId(sessions[0].id);
    }
  }, [sessions, currentSessionId]);

  const value: SessionContextType = {
    currentSessionId,
    currentSession: currentSession || null,
    sessions,
    createSession,
    selectSession,
    refreshSessions,
    isCreatingSession: createSessionMutation.isPending,
    isLoadingSessions,
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}