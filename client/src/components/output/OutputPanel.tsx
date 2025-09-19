import { Copy, Download, FileCode } from "lucide-react";
import { RAHYABResult } from "@/types/rahyab";
import { useRAHYAB } from "@/hooks/use-rahyab";
import { useToast } from "@/hooks/use-toast";

interface OutputPanelProps {
  result?: RAHYABResult;
  queryId: string | null;
}

export default function OutputPanel({ result, queryId }: OutputPanelProps) {
  const { exportJSON, exportXML, copyToClipboard } = useRAHYAB();
  const { toast } = useToast();

  const handleCopy = async () => {
    if (!result) return;
    
    const success = await copyToClipboard(result);
    if (success) {
      toast({
        title: "کپی شد",
        description: "نتیجه در کلیپ‌بورد کپی شد"
      });
    }
  };

  const handleDownloadJSON = async () => {
    if (!queryId) return;
    await exportJSON(queryId);
    toast({
      title: "دانلود شد",
      description: "فایل JSON دانلود شد"
    });
  };

  const handleExportXML = async () => {
    if (!queryId) return;
    await exportXML(queryId);
    toast({
      title: "صادر شد",
      description: "فایل XML صادر شد"
    });
  };

  const getDisplayContent = () => {
    if (!result) {
      return `{
  "status": "منتظر نتیجه پردازش...",
  "message": "پس از تکمیل پردازش، نتیجه نهایی اینجا نمایش داده می‌شود"
}`;
    }

    return JSON.stringify(result, null, 2);
  };

  return (
    <div className="bg-card border-t border-border p-6 max-h-96 overflow-y-auto scrollbar-thin">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">خروجی نهایی (JSON)</h3>
        <div className="flex items-center space-x-2 space-x-reverse">
          <button 
            onClick={handleCopy}
            disabled={!result}
            className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed" 
            data-testid="button-copy-output"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button 
            onClick={handleDownloadJSON}
            disabled={!result || !queryId}
            className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed" 
            data-testid="button-download-output"
          >
            <Download className="w-4 h-4" />
          </button>
          <button 
            onClick={handleExportXML}
            disabled={!result || !queryId}
            className="p-2 hover:bg-secondary rounded-lg transition-colors text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed" 
            data-testid="button-export-xml"
          >
            <FileCode className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="bg-input rounded-lg p-4 terminal-font text-sm overflow-x-auto">
        <pre className="text-muted-foreground whitespace-pre-wrap" data-testid="text-output-content">
          {getDisplayContent()}
        </pre>
      </div>
    </div>
  );
}
