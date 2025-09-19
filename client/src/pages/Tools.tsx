import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Wrench, 
  Search, 
  GitBranch, 
  Download, 
  Star,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  Shield,
  Zap,
  Target,
  Activity
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface DetectedTool {
  id: string;
  name: string;
  type: 'proxy' | 'panel' | 'client' | 'server';
  version: string;
  confidence: number;
  repository: string;
  lastUpdate: string;
  stars: number;
  vulnerabilities: number;
  status: 'active' | 'deprecated' | 'suspicious';
  description: string;
}

const Tools = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Fetch detected tools
  const { data: tools, isLoading } = useQuery<DetectedTool[]>({
    queryKey: ['/api/tools/detected', searchQuery, selectedCategory],
    refetchInterval: 120000, // Update every 2 minutes
  });

  // Tool scan mutation
  const scanMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await fetch('/api/tools/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tools/detected'] });
    }
  });

  // Mock data for demo
  const mockTools: DetectedTool[] = [
    {
      id: "1",
      name: "v2ray-core",
      type: "proxy",
      version: "4.45.2", 
      confidence: 98,
      repository: "v2fly/v2ray-core",
      lastUpdate: "۲ روز پیش",
      stars: 45000,
      vulnerabilities: 0,
      status: "active",
      description: "هسته اصلی V2Ray برای proxy و دور زدن سانسور"
    },
    {
      id: "2",
      name: "Xray-core", 
      type: "proxy",
      version: "1.8.4",
      confidence: 96,
      repository: "XTLS/Xray-core",
      lastUpdate: "۱ روز پیش",
      stars: 23000,
      vulnerabilities: 0,
      status: "active", 
      description: "نسخه بهبود یافته V2Ray با پروتکل‌های جدید"
    },
    {
      id: "3",
      name: "marzban",
      type: "panel",
      version: "0.4.6",
      confidence: 94,
      repository: "Gozargah/Marzban",
      lastUpdate: "۳ روز پیش", 
      stars: 8900,
      vulnerabilities: 1,
      status: "active",
      description: "پنل مدیریت یکپارچه برای Xray"
    },
    {
      id: "4",
      name: "hiddify-config",
      type: "panel",
      version: "10.0.0",
      confidence: 91,
      repository: "hiddify/hiddify-config",
      lastUpdate: "۱ هفته پیش",
      stars: 6500,
      vulnerabilities: 0,
      status: "active",
      description: "تنظیمات خودکار و پنل مدیریت هیدیفای"
    },
    {
      id: "5",
      name: "shadowsocks-libev",
      type: "proxy", 
      version: "3.3.5",
      confidence: 89,
      repository: "shadowsocks/shadowsocks-libev",
      lastUpdate: "۲ ماه پیش",
      stars: 10500,
      vulnerabilities: 2,
      status: "deprecated",
      description: "پیاده‌سازی C شدوساکس"
    }
  ];

  const currentTools = tools || mockTools;

  const filteredTools = currentTools.filter(tool => {
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         tool.description.includes(searchQuery);
    const matchesCategory = selectedCategory === "all" || tool.type === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'deprecated': return 'bg-orange-500';
      case 'suspicious': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'proxy': return Shield;
      case 'panel': return Target;
      case 'client': return Download;
      case 'server': return Activity;
      default: return Wrench;
    }
  };

  const handleScan = () => {
    scanMutation.mutate(searchQuery);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">ابزارهای تشخیص</h1>
          <p className="text-muted-foreground mt-1">
            شناسایی و تحلیل ابزارهای ضد-سانسور موجود در اکوسیستم
          </p>
        </div>
        <Badge variant="outline" className="flex items-center space-x-1 space-x-reverse">
          <Eye className="w-4 h-4" />
          <span>{filteredTools.length} ابزار شناسایی شده</span>
        </Badge>
      </div>

      {/* Search and Scan */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 space-x-reverse">
            <Search className="w-5 h-5" />
            <span>جستجو و شناسایی ابزارها</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2 space-x-reverse">
            <Input 
              placeholder="نام ابزار، repository یا کلمه کلیدی..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
              data-testid="input-tool-search"
            />
            <Button 
              onClick={handleScan}
              disabled={scanMutation.isPending}
              data-testid="button-scan-tools"
            >
              <Search className="w-4 h-4 ml-2" />
              {scanMutation.isPending ? "در حال اسکن..." : "اسکن"}
            </Button>
          </div>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">همه</TabsTrigger>
              <TabsTrigger value="proxy">پروکسی</TabsTrigger>
              <TabsTrigger value="panel">پنل</TabsTrigger>
              <TabsTrigger value="client">کلاینت</TabsTrigger>
              <TabsTrigger value="server">سرور</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {/* Tools List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="text-muted-foreground mt-2">در حال بارگذاری ابزارها...</p>
          </div>
        ) : (
          filteredTools.map((tool) => {
            const TypeIcon = getTypeIcon(tool.type);
            return (
              <Card key={tool.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className="p-2 bg-secondary rounded-lg">
                        <TypeIcon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{tool.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">نسخه {tool.version}</p>
                      </div>
                    </div>
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(tool.status)}`}></div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                  
                  {/* Metrics */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <Star className="w-4 h-4 text-yellow-500" />
                      <span>{tool.stars.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <GitBranch className="w-4 h-4 text-blue-500" />
                      <span>{tool.repository}</span>
                    </div>
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <Clock className="w-4 h-4 text-green-500" />
                      <span>{tool.lastUpdate}</span>
                    </div>
                    <div className="flex items-center space-x-1 space-x-reverse">
                      {tool.vulnerabilities > 0 ? (
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                      ) : (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      )}
                      <span>{tool.vulnerabilities} آسیب‌پذیری</span>
                    </div>
                  </div>

                  {/* Confidence */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>سطح اطمینان تشخیص</span>
                      <span className="font-medium">{tool.confidence}%</span>
                    </div>
                    <Progress value={tool.confidence} className="h-2" />
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 space-x-reverse pt-2">
                    <Button size="sm" variant="outline" className="flex-1" data-testid={`button-analyze-${tool.id}`}>
                      <Zap className="w-4 h-4 ml-1" />
                      تحلیل عمیق
                    </Button>
                    <Button size="sm" variant="outline" data-testid={`button-details-${tool.id}`}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Adversarial Warning */}
      <Alert className="border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-900/20">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription className="text-right">
          <strong>هشدار adversarial:</strong> این ابزارها از دیدگاه تهاجمی مورد بررسی قرار می‌گیرند. 
          هدف شناسایی نقاط ضعف و ارائه راهکارهای مقاوم‌سازی است.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default Tools;