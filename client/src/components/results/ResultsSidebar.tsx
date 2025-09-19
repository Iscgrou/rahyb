import { QueryData } from "@/types/rahyab";

interface ResultsSidebarProps {
  queryData?: QueryData;
}

export default function ResultsSidebar({ queryData }: ResultsSidebarProps) {
  const getGeminiStatus = () => {
    if (!queryData?.query) return "مقداردهی";
    
    switch (queryData.query.status) {
      case "processing": return "پردازش";
      case "completed": return "تکمیل";
      case "failed": return "خطا";
      default: return "آماده";
    }
  };

  const renderProcessingStatus = () => {
    const status = getGeminiStatus();
    
    return (
      <div className="bg-card rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold mb-3">وضعیت پردازش</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Gemini 2.5 Pro</span>
            <div className={`w-2 h-2 rounded-full ${
              status === "پردازش" ? "bg-chart-3 processing-animation" : 
              status === "تکمیل" ? "bg-chart-1" : 
              status === "خطا" ? "bg-destructive" : "bg-muted"
            }`}></div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Deep Search</span>
            <div className={`w-2 h-2 rounded-full ${
              queryData?.query?.deepSearch && status === "پردازش" ? "bg-chart-1" : "bg-muted"
            }`}></div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Red Team Analysis</span>
            <div className={`w-2 h-2 rounded-full ${
              queryData?.query?.adversarialMode && status === "تکمیل" ? "bg-chart-1" : "bg-muted"
            }`}></div>
          </div>
        </div>
      </div>
    );
  };

  const renderEvidenceSources = () => {
    const sources = queryData?.sources || [];
    
    return (
      <div className="bg-card rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold mb-3">پرونده شواهد</h3>
        <div className="space-y-2">
          {sources.length === 0 ? (
            <div className="text-xs text-muted-foreground text-center py-4">
              منتظر شواهد...
            </div>
          ) : (
            sources.map((source, index) => (
              <div 
                key={index} 
                className={`text-xs p-2 bg-muted rounded border-r-2 ${
                  source.relevanceScore >= 9 ? "border-chart-1" :
                  source.relevanceScore >= 7 ? "border-chart-2" : "border-chart-3"
                }`}
              >
                <div className="font-medium">{source.title}</div>
                <div className="text-muted-foreground">relevanceScore: {source.relevanceScore}</div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  const renderVulnerabilityAssessment = () => {
    const redTeamAnalysis = queryData?.result?.redTeamAnalysis;
    
    return (
      <div className="bg-card rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold mb-3 text-destructive">تحلیل تیم قرمز</h3>
        <div className="space-y-3">
          {redTeamAnalysis ? (
            <>
              <div className="bg-destructive/10 rounded-lg p-3 border border-destructive/20">
                <h4 className="text-xs font-medium text-destructive mb-1">نقاط ضعف احتمالی</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  {redTeamAnalysis.potentialFailures.map((failure, index) => (
                    <li key={index}>• {failure}</li>
                  ))}
                </ul>
              </div>
              
              <div className="bg-chart-3/10 rounded-lg p-3 border border-chart-3/20">
                <h4 className="text-xs font-medium text-chart-3 mb-1">استراتژی کاهش ریسک</h4>
                <ul className="text-xs text-muted-foreground space-y-1">
                  {redTeamAnalysis.mitigationStrategies.map((strategy, index) => (
                    <li key={index}>• {strategy}</li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="text-xs text-muted-foreground text-center py-4">
              منتظر تحلیل تیم قرمز...
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderConceptualMapPreview = () => {
    const visualData = queryData?.result?.visualData;
    
    return (
      <div className="bg-card rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold mb-3">نقشه مفهومی</h3>
        <div className="grid-bg rounded-lg h-32 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            {visualData && visualData.nodes.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {visualData.nodes.slice(0, 4).map((node, index) => (
                  <div 
                    key={node.id}
                    className={`w-8 h-8 ${
                      node.type === "protocol" ? "bg-primary" :
                      node.type === "tool" ? "bg-chart-2" :
                      node.type === "vulnerability" ? "bg-destructive" : "bg-accent"
                    } rounded-full flex items-center justify-center`}
                    title={node.label}
                  >
                    <span className="text-xs font-mono text-background">
                      {node.label.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">منتظر نقشه مفهومی...</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {renderProcessingStatus()}
      {renderEvidenceSources()}
      {renderVulnerabilityAssessment()}
      {renderConceptualMapPreview()}
    </>
  );
}
