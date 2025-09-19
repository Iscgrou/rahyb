import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  Search, 
  Target, 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Eye,
  Zap,
  FileText,
  GitBranch,
  TrendingUp
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface AnalysisResult {
  id: string;
  tool: string;
  version: string;
  confidence: number;
  threats: string[];
  recommendations: string[];
  timestamp: string;
  status: 'completed' | 'processing' | 'failed';
}

const Analysis = () => {
  const [analysisTarget, setAnalysisTarget] = useState("");
  const [analysisType, setAnalysisType] = useState("url");

  // Fetch recent analyses
  const { data: analyses, isLoading } = useQuery<AnalysisResult[]>({
    queryKey: ['/api/analysis/recent'],
    refetchInterval: 45000, // Update every 45 seconds
  });

  // Analysis mutation
  const analysisMutation = useMutation({
    mutationFn: async (data: { target: string; type: string }) => {
      const response = await fetch('/api/analysis/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/analysis/recent'] });
      setAnalysisTarget("");
    }
  });

  // Mock data for demo
  const mockAnalyses: AnalysisResult[] = [
    {
      id: "1",
      tool: "V2Ray",
      version: "4.45.2",
      confidence: 95,
      threats: ["شناسایی ترافیک", "تحلیل الگو"],
      recommendations: ["استفاده از تنظیمات پیشرفته", "تغییر پورت‌ها"],
      timestamp: "۲ دقیقه پیش",
      status: "completed"
    },
    {
      id: "2", 
      tool: "Xray-core",
      version: "1.8.4",
      confidence: 88,
      threats: ["کشف پروتکل", "فینگرپرینت TLS"],
      recommendations: ["تنظیم reality", "استفاده از fallback"],
      timestamp: "۵ دقیقه پیش", 
      status: "completed"
    },
    {
      id: "3",
      tool: "Marzban",
      version: "0.4.6",
      confidence: 92,
      threats: ["آشکارسازی پنل", "تحلیل ترافیک"],
      recommendations: ["تغییر آدرس پنل", "فعال‌سازی احراز هویت دوعاملی"],
      timestamp: "۱۰ دقیقه پیش",
      status: "processing"
    }
  ];

  const currentAnalyses = analyses || mockAnalyses;

  const handleStartAnalysis = () => {
    if (!analysisTarget.trim()) return;
    
    analysisMutation.mutate({
      target: analysisTarget,
      type: analysisType
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-500';
      case 'processing': return 'text-blue-500';
      case 'failed': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'processing': return Clock;
      case 'failed': return AlertTriangle;
      default: return Clock;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">تحلیل تکنولوژی‌های ضد-سانسور</h1>
          <p className="text-muted-foreground mt-1">
            تحلیل adversarial ابزارهای V2Ray، Xray، Marzban و سایر تکنولوژی‌ها
          </p>
        </div>
        <Badge variant="outline" className="flex items-center space-x-1 space-x-reverse">
          <Brain className="w-4 h-4" />
          <span>ذهنیت تخاصمی فعال</span>
        </Badge>
      </div>

      {/* Analysis Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 space-x-reverse">
            <Target className="w-5 h-5" />
            <span>شروع تحلیل جدید</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={analysisType} onValueChange={setAnalysisType}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="url">آدرس URL</TabsTrigger>
              <TabsTrigger value="config">فایل کانفیگ</TabsTrigger>
              <TabsTrigger value="traffic">تحلیل ترافیک</TabsTrigger>
            </TabsList>
            
            <TabsContent value="url" className="space-y-4">
              <Input 
                placeholder="https://example.com یا آی‌پی سرور"
                value={analysisTarget}
                onChange={(e) => setAnalysisTarget(e.target.value)}
                data-testid="input-analysis-url"
              />
            </TabsContent>
            
            <TabsContent value="config" className="space-y-4">
              <Textarea 
                placeholder="محتوای فایل کانفیگ V2Ray/Xray را اینجا وارد کنید..."
                value={analysisTarget}
                onChange={(e) => setAnalysisTarget(e.target.value)}
                rows={6}
                data-testid="textarea-config"
              />
            </TabsContent>
            
            <TabsContent value="traffic" className="space-y-4">
              <Input 
                placeholder="آدرس یا شناسه جلسه برای تحلیل ترافیک"
                value={analysisTarget}
                onChange={(e) => setAnalysisTarget(e.target.value)}
                data-testid="input-traffic-session"
              />
            </TabsContent>
          </Tabs>

          <Button 
            onClick={handleStartAnalysis}
            disabled={!analysisTarget.trim() || analysisMutation.isPending}
            className="w-full flex items-center space-x-2 space-x-reverse"
            data-testid="button-start-analysis"
          >
            <Search className="w-4 h-4" />
            <span>{analysisMutation.isPending ? "در حال تحلیل..." : "شروع تحلیل"}</span>
          </Button>
        </CardContent>
      </Card>

      {/* Recent Analyses */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 space-x-reverse">
            <FileText className="w-5 h-5" />
            <span>تحلیل‌های اخیر</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="text-muted-foreground mt-2">در حال بارگذاری...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {currentAnalyses.map((analysis) => {
                const StatusIcon = getStatusIcon(analysis.status);
                return (
                  <div key={analysis.id} className="border border-border rounded-lg p-4 hover:bg-secondary/30 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <StatusIcon className={`w-5 h-5 ${getStatusColor(analysis.status)}`} />
                        <div>
                          <h3 className="font-semibold text-foreground">{analysis.tool}</h3>
                          <p className="text-sm text-muted-foreground">نسخه {analysis.version}</p>
                        </div>
                      </div>
                      <div className="text-left">
                        <Badge variant="outline">{analysis.confidence}% اطمینان</Badge>
                        <p className="text-xs text-muted-foreground mt-1">{analysis.timestamp}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-2 flex items-center space-x-1 space-x-reverse">
                          <AlertTriangle className="w-4 h-4 text-orange-500" />
                          <span>تهدیدات شناسایی شده:</span>
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {analysis.threats.map((threat, index) => (
                            <Badge key={index} variant="destructive" className="text-xs">
                              {threat}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-2 flex items-center space-x-1 space-x-reverse">
                          <Shield className="w-4 h-4 text-green-500" />
                          <span>توصیه‌های امنیتی:</span>
                        </h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {analysis.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start space-x-2 space-x-reverse">
                              <span className="text-primary">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Progress value={analysis.confidence} className="h-2" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Adversarial Insights */}
      <Alert className="border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-900/20">
        <Eye className="h-4 w-4" />
        <AlertDescription className="text-right">
          <strong>رویکرد adversarial:</strong> این تحلیل‌ها از دیدگاه مهاجم انجام می‌شود تا 
          نقاط ضعف احتمالی در پیکربندی‌های ضد-سانسور شناسایی شده و راه‌حل‌های مقاوم ارائه دهد.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default Analysis;