import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { 
  Activity, 
  Shield, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Target,
  Zap,
  Eye,
  Lock,
  RefreshCw,
  Download
} from "lucide-react";

interface DashboardMetrics {
  activeScans: number;
  detectedTools: number;
  threatLevel: string;
  uptime: string;
  lastUpdate: string;
  processingStatus: string;
}

const Dashboard = () => {
  const { toast } = useToast();
  
  // Fetch dashboard metrics
  const { data: metrics, isLoading } = useQuery<DashboardMetrics>({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 30000, // Update every 30 seconds
  });

  // Fetch recent activities
  const { data: activities } = useQuery({
    queryKey: ['/api/dashboard/activities'],
    refetchInterval: 60000, // Update every minute
  });
  
  // Fetch data sources statistics
  const { data: sourceStats } = useQuery({
    queryKey: ['/api/sources/stats'],
    refetchInterval: 120000, // Update every 2 minutes
  });
  
  // Data refresh mutation
  const refreshDataMutation = useMutation({
    mutationFn: () => apiRequest('/api/sources/init', {
      method: 'POST',
      body: JSON.stringify({})
    }),
    onSuccess: (data) => {
      toast({
        title: 'بروزرسانی داده‌ها آغاز شد',
        description: `استخراج جدیدترین داده‌ها شروع شد. Job ID: ${data.jobId.slice(-8)}`,
      });
      // Refresh all queries
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/metrics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sources/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analysis/recent'] });
    },
    onError: (error) => {
      toast({
        title: 'خطا در بروزرسانی داده‌ها',
        description: error instanceof Error ? error.message : 'خطای نامشخص',
        variant: 'destructive'
      });
    }
  });

  // Mock data for now
  const mockMetrics: DashboardMetrics = {
    activeScans: 12,
    detectedTools: 8,
    threatLevel: "متوسط",
    uptime: "۹۹.۸%",
    lastUpdate: "۳ دقیقه پیش",
    processingStatus: "فعال"
  };

  const currentMetrics = metrics || mockMetrics;

  const quickStats = [
    {
      title: "اسکن‌های فعال",
      value: currentMetrics.activeScans,
      icon: Activity,
      color: "text-blue-500",
      bgColor: "bg-blue-50 dark:bg-blue-900/20"
    },
    {
      title: "ابزارهای شناسایی شده",
      value: currentMetrics.detectedTools,
      icon: Shield,
      color: "text-green-500", 
      bgColor: "bg-green-50 dark:bg-green-900/20"
    },
    {
      title: "سطح تهدید",
      value: currentMetrics.threatLevel,
      icon: AlertTriangle,
      color: "text-orange-500",
      bgColor: "bg-orange-50 dark:bg-orange-900/20"
    },
    {
      title: "آپتایم سیستم",
      value: currentMetrics.uptime,
      icon: TrendingUp,
      color: "text-purple-500",
      bgColor: "bg-purple-50 dark:bg-purple-900/20"
    }
  ];

  const systemStatus = [
    { name: "موتور تحلیل", status: "active", health: 98 },
    { name: "web scraping", status: "active", health: 95 },
    { name: "adversarial analysis", status: "active", health: 92 },
    { name: "تشخیص ابزارها", status: "active", health: 97 }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">داشبورد رهیاب</h1>
          <p className="text-muted-foreground mt-1">
            سامانه تحلیل هوشمند ضد-سانسور با رویکرد adversarial
          </p>
        </div>
        <div className="flex items-center space-x-2 space-x-reverse">
          <Badge 
            variant={currentMetrics.processingStatus === "فعال" ? "default" : "secondary"}
            className="flex items-center space-x-1 space-x-reverse"
          >
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>{currentMetrics.processingStatus}</span>
          </Badge>
          <p className="text-sm text-muted-foreground">
            آخرین به‌روزرسانی: {currentMetrics.lastUpdate}
          </p>
        </div>
      </div>

      {/* Alert for adversarial approach */}
      <Alert className="border-primary/20 bg-primary/5">
        <Eye className="h-4 w-4" />
        <AlertDescription className="text-right">
          <strong>رویکرد ذهنیت تخاصمی:</strong> سیستم با تکنیک‌های adversarial برای شناسایی و تحلیل 
          تکنولوژی‌های دور زدن سانسور به روش مقاوم در برابر شکنندگی عمل می‌کند.
        </AlertDescription>
      </Alert>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickStats.map((stat, index) => (
          <Card key={index} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Health */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 space-x-reverse">
              <Target className="w-5 h-5" />
              <span>سلامت سیستم</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {systemStatus.map((system, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{system.name}</span>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className="text-sm text-muted-foreground">{system.health}%</span>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  </div>
                </div>
                <Progress value={system.health} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 space-x-reverse">
              <Zap className="w-5 h-5" />
              <span>تحلیل‌های اخیر</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { tool: "V2Ray", status: "تشخیص داده شد", time: "۲ دقیقه پیش", type: "success" },
                { tool: "Xray-core", status: "در حال تحلیل", time: "۵ دقیقه پیش", type: "processing" },
                { tool: "Marzban Panel", status: "تشخیص داده شد", time: "۸ دقیقه پیش", type: "success" },
                { tool: "ShadowsocksR", status: "مشکوک", time: "۱۲ دقیقه پیش", type: "warning" }
              ].map((analysis, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                  <div className="flex items-center space-x-3 space-x-reverse">
                    <div className={`w-3 h-3 rounded-full ${
                      analysis.type === 'success' ? 'bg-green-500' :
                      analysis.type === 'processing' ? 'bg-blue-500 animate-pulse' :
                      'bg-orange-500'
                    }`}></div>
                    <div>
                      <p className="text-sm font-medium">{analysis.tool}</p>
                      <p className="text-xs text-muted-foreground">{analysis.status}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1 space-x-reverse text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{analysis.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Data Sources Status */}
      {sourceStats && (
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center space-x-2 space-x-reverse">
                <Download className="w-5 h-5" />
                <span>وضعیت منابع داده</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refreshDataMutation.mutate()}
                disabled={refreshDataMutation.isPending}
                className="text-emerald-100 hover:bg-emerald-400/20"
                data-testid="button-refresh-data"
              >
                {refreshDataMutation.isPending ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                {refreshDataMutation.isPending ? 'در حال بروزرسانی...' : 'بروزرسانی داده‌ها'}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold">{sourceStats.totalSources || 0}</div>
                <div className="text-xs text-emerald-100">کل منابع</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{sourceStats.enabledSources || 0}</div>
                <div className="text-xs text-emerald-100">منابع فعال</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{sourceStats.activeJobs || 0}</div>
                <div className="text-xs text-emerald-100">کار در حال انجام</div>
              </div>
            </div>
            {sourceStats.lastUpdateTimes && sourceStats.lastUpdateTimes.length > 0 && (
              <div className="mt-4 pt-4 border-t border-emerald-400/30">
                <div className="text-xs text-emerald-100 mb-2">آخرین به‌روزرسانی‌ها:</div>
                <div className="space-y-1">
                  {sourceStats.lastUpdateTimes.slice(0, 3).map((source: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-xs text-emerald-100">
                      <span>{source.name}</span>
                      <span>{new Date(source.lastProcessed).toLocaleTimeString('fa-IR')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4">
        <Button className="flex items-center space-x-2 space-x-reverse" data-testid="button-start-scan">
          <Activity className="w-4 h-4" />
          <span>شروع اسکن جدید</span>
        </Button>
        <Button variant="outline" className="flex items-center space-x-2 space-x-reverse" data-testid="button-view-logs">
          <Eye className="w-4 h-4" />
          <span>مشاهده گزارش‌ها</span>
        </Button>
        <Button variant="outline" className="flex items-center space-x-2 space-x-reverse" data-testid="button-security-settings">
          <Lock className="w-4 w-4" />
          <span>تنظیمات امنیتی</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => refreshDataMutation.mutate()}
          disabled={refreshDataMutation.isPending}
          className="flex items-center space-x-2 space-x-reverse"
          data-testid="button-manual-refresh"
        >
          {refreshDataMutation.isPending ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>{refreshDataMutation.isPending ? 'در حال بروزرسانی...' : 'بروزرسانی دستی'}</span>
        </Button>
      </div>
    </div>
  );
};

export default Dashboard;