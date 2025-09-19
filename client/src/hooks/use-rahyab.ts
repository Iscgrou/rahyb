import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { QueryOptions, ProcessingStatus, QueryData, RAHYABResult } from "@/types/rahyab";

export function useRAHYAB() {
  const queryClient = useQueryClient();
  const [activeQueryId, setActiveQueryId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'reconnecting'>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // WebSocket connection with reconnection logic and exponential backoff
  const connectWebSocket = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/rahyab`;
    
    // Clear any existing reconnection timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    setConnectionStatus('connecting');
    
    try {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        console.log('Connected to RAH-YAB processing stream');
        setConnectionStatus('connected');
        reconnectAttemptsRef.current = 0; // Reset reconnection attempts
        
        // Start client-side heartbeat
        startHeartbeat();
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'processing_complete') {
            queryClient.invalidateQueries({ queryKey: ['/api/queries', data.queryId] });
            setActiveQueryId(null);
          } else if (data.type === 'processing_failed') {
            queryClient.invalidateQueries({ queryKey: ['/api/queries', data.queryId] });
            setActiveQueryId(null);
          } else if (data.type === 'processing_update') {
            setProcessingStatus(data.status);
          } else if (data.type === 'pong') {
            // Server responded to our ping
            console.log('Received pong from server');
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('WebSocket connection closed:', event.code, event.reason);
        setConnectionStatus('disconnected');
        stopHeartbeat();
        
        // Attempt to reconnect with exponential backoff (unless it's a deliberate close)
        if (event.code !== 1000) {
          attemptReconnection();
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('disconnected');
      };

    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      setConnectionStatus('disconnected');
      attemptReconnection();
    }
  }, [queryClient]);
  
  // Exponential backoff reconnection logic
  const attemptReconnection = useCallback(() => {
    const maxAttempts = 10;
    const baseDelay = 1000; // Start with 1 second
    const maxDelay = 30000; // Max 30 seconds
    
    if (reconnectAttemptsRef.current >= maxAttempts) {
      console.error('Max reconnection attempts reached. Giving up.');
      setConnectionStatus('disconnected');
      return;
    }
    
    const attempt = reconnectAttemptsRef.current;
    const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${attempt + 1}/${maxAttempts})`);
    setConnectionStatus('reconnecting');
    
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectAttemptsRef.current++;
      connectWebSocket();
    }, delay);
  }, [connectWebSocket]);
  
  // Client-side heartbeat to detect connection issues
  const startHeartbeat = useCallback(() => {
    stopHeartbeat(); // Clear any existing interval
    
    heartbeatIntervalRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000); // Send ping every 25 seconds (before server's 30s timeout)
  }, []);
  
  const stopHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);
  
  // Initialize WebSocket connection
  useEffect(() => {
    connectWebSocket();
    
    return () => {
      // Cleanup on unmount
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      stopHeartbeat();
      if (wsRef.current) {
        wsRef.current.close(1000, 'Component unmounting');
      }
    };
  }, [connectWebSocket, stopHeartbeat]);

  // Submit new query
  const submitQuery = useMutation({
    mutationFn: async (data: { content: string } & QueryOptions) => {
      const response = await apiRequest('POST', '/api/queries', data);
      return await response.json();
    },
    onSuccess: (data) => {
      setActiveQueryId(data.queryId);
      queryClient.invalidateQueries({ queryKey: ['/api/queries'] });
    },
    onError: (error) => {
      console.error('Failed to submit query:', error);
    }
  });

  // Get query data with proper TanStack Query v5 refetchInterval
  const useQueryData = (queryId: string | null) => {
    return useQuery<QueryData>({
      queryKey: ['/api/queries', queryId],
      enabled: !!queryId,
      refetchInterval: (query) => {
        // In TanStack Query v5, access data through query.state.data
        const queryData = query.state.data;
        // Keep polling if query is still processing
        if (queryData?.query?.status === 'processing') {
          return 2000; // Poll every 2 seconds
        }
        return false; // Stop polling when completed
      }
    });
  };

  // Get all queries
  const useAllQueries = () => {
    return useQuery({
      queryKey: ['/api/queries'],
    });
  };

  // Export functions
  const exportJSON = async (queryId: string) => {
    try {
      const response = await fetch(`/api/queries/${queryId}/export/json`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rahyab-result-${queryId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export JSON:', error);
    }
  };

  const exportXML = async (queryId: string) => {
    try {
      const response = await fetch(`/api/queries/${queryId}/export/xml`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rahyab-result-${queryId}.xml`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export XML:', error);
    }
  };

  const copyToClipboard = async (result: RAHYABResult) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      return true;
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      return false;
    }
  };

  return {
    submitQuery,
    useQueryData,
    useAllQueries,
    activeQueryId,
    processingStatus,
    connectionStatus,
    exportJSON,
    exportXML,
    copyToClipboard,
    // Expose reconnection function for manual reconnection if needed
    reconnect: connectWebSocket
  };
}
