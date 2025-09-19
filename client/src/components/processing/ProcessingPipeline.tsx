import { Split, Database, Search, RefreshCw } from "lucide-react";
import { QueryData, ProcessingPhase } from "@/types/rahyab";

interface ProcessingPipelineProps {
  queryData?: QueryData;
}

export default function ProcessingPipeline({ queryData }: ProcessingPipelineProps) {
  const phases = queryData?.processingPhases || [];
  
  const getPhaseIcon = (phaseName: string) => {
    switch (phaseName) {
      case "QUERY_DECONSTRUCTION": return Split;
      case "KNOWLEDGE_BASE_QUERYING": return Database;
      case "PARALLELIZED_DATA_MINING": return Search;
      case "ITERATIVE_REASONING": return RefreshCw;
      default: return Split;
    }
  };

  const getPhaseColor = (status: string) => {
    switch (status) {
      case "active": return "chart-1";
      case "completed": return "chart-3";
      case "failed": return "destructive";
      default: return "muted-foreground";
    }
  };

  const renderPhase = (phase: ProcessingPhase, index: number) => {
    const Icon = getPhaseIcon(phase.name);
    const colorClass = getPhaseColor(phase.status);
    
    return (
      <div key={phase.name} className="bg-card rounded-lg border border-border p-6">
        <div className="flex items-center space-x-3 space-x-reverse mb-4">
          <div className={`w-8 h-8 bg-${colorClass}/20 rounded-lg flex items-center justify-center`}>
            <Icon className={`w-4 h-4 text-${colorClass}`} />
          </div>
          <h3 className="text-lg font-semibold">PHASE: {phase.name}</h3>
          <div className={`px-2 py-1 bg-${colorClass}/20 text-${colorClass} rounded text-xs ${phase.status === 'active' ? 'processing-animation' : ''}`}>
            {getStatusText(phase.status)}
          </div>
        </div>
        
        <div className="space-y-4">
          {renderPhaseContent(phase)}
        </div>
      </div>
    );
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "active": return "فعال";
      case "completed": return "تکمیل";
      case "failed": return "ناموفق";
      default: return "در انتظار";
    }
  };

  const renderPhaseContent = (phase: ProcessingPhase) => {
    if (!phase.data) return null;

    switch (phase.name) {
      case "QUERY_DECONSTRUCTION":
        return (
          <div className="space-y-4">
            {phase.data.primaryObjectives && (
              <div className="bg-muted rounded-lg p-4">
                <h4 className="font-medium text-sm mb-2">تجزیه اهداف اصلی:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {phase.data.primaryObjectives.map((obj: string, i: number) => (
                    <li key={i}>• {obj}</li>
                  ))}
                </ul>
              </div>
            )}
            
            {phase.data.implicitGoals && (
              <div className="bg-muted rounded-lg p-4">
                <h4 className="font-medium text-sm mb-2">اهداف ضمنی:</h4>
                <p className="text-sm text-muted-foreground">{phase.data.implicitGoals}</p>
              </div>
            )}
          </div>
        );

      case "KNOWLEDGE_BASE_QUERYING":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted rounded-lg p-4">
              <h4 className="font-medium text-sm mb-2 flex items-center">
                <Database className="w-4 h-4 ml-2" />
                منابع Xray Core
              </h4>
              <div className="text-xs text-muted-foreground space-y-1">
                <div>• XTLS/Xray-core: v1.8.6</div>
                <div>• REALITY Protocol: مستقر</div>
                <div>• uTLS Fingerprinting: فعال</div>
              </div>
            </div>
            
            <div className="bg-muted rounded-lg p-4">
              <h4 className="font-medium text-sm mb-2 flex items-center">
                <Database className="w-4 h-4 ml-2" />
                پنل Marzban
              </h4>
              <div className="text-xs text-muted-foreground space-y-1">
                <div>• REST API: کامل</div>
                <div>• Multi-protocol: پشتیبانی</div>
                <div>• User Management: پیشرفته</div>
              </div>
            </div>
          </div>
        );

      case "PARALLELIZED_DATA_MINING":
        return (
          <div className="space-y-3">
            {phase.data.sources?.map((source: any, i: number) => (
              <div key={i} className="bg-muted rounded-lg p-3 border-r-4 border-chart-3">
                <div className="text-sm font-medium">FOUND_SOURCE</div>
                <div className="text-xs text-muted-foreground mt-1">URL: {source.url}</div>
                <div className="text-xs mt-1">{source.summary}</div>
              </div>
            ))}
          </div>
        );

      case "ITERATIVE_REASONING":
        return (
          <div className="terminal-font text-sm bg-input rounded-lg p-4 text-muted-foreground overflow-x-auto">
            <div>
              reasoning → thinking → refining<br/>
              ├── Analysis: {phase.data.currentFocus || "REALITY protocol resilience"}<br/>
              ├── Vulnerability: {phase.data.vulnerability || "SNI-based detection"}<br/>
              └── Mitigation: {phase.data.mitigation || "Multi-domain switching"}<br/>
            </div>
          </div>
        );

      default:
        return <div className="text-sm text-muted-foreground">پردازش در حال انجام...</div>;
    }
  };

  if (!queryData || phases.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>هیچ فرآیند پردازشی در حال اجرا نیست</p>
        <p className="text-sm mt-2">برای شروع، سوال خود را وارد کنید</p>
      </div>
    );
  }

  return (
    <>
      {phases.map((phase, index) => renderPhase(phase, index))}
    </>
  );
}
