import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { QueryOptions, ProcessingStatus, QueryData, RAHYABResult } from "@/types/rahyab";

export function useRAHYAB() {
  const queryClient = useQueryClient();
  const [activeQueryId, setActiveQueryId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Connect to WebSocket for real-time updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        console.log('Connected to RAH-YAB processing stream');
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
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [queryClient]);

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

  // Get query data
  const useQueryData = (queryId: string | null) => {
    return useQuery<QueryData>({
      queryKey: ['/api/queries', queryId],
      enabled: !!queryId,
      refetchInterval: (data) => {
        // Keep polling if query is still processing
        if (data?.query?.status === 'processing') {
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
    exportJSON,
    exportXML,
    copyToClipboard
  };
}
