import { BrainCircuit, Search, Database, ShieldCheck, Network, User } from "lucide-react";

export default function Sidebar() {
  const protocols = [
    { name: "V2Ray", color: "bg-chart-1" },
    { name: "Xray", color: "bg-chart-2" },
    { name: "Marzban", color: "bg-chart-3" }
  ];

  return (
    <div className="w-64 bg-card border-l border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <BrainCircuit className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-primary glow-text">RAH-YAB</h1>
            <p className="text-xs text-muted-foreground">دستیار استراتژیک</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          <a 
            href="#" 
            className="flex items-center space-x-3 space-x-reverse p-3 rounded-lg bg-primary/10 text-primary"
            data-testid="nav-deep-analysis"
          >
            <Search className="w-5 h-5" />
            <span>تحلیل عمیق</span>
          </a>
          <a 
            href="#" 
            className="flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-secondary transition-colors"
            data-testid="nav-knowledge-base"
          >
            <Database className="w-5 h-5" />
            <span>پایگاه دانش</span>
          </a>
          <a 
            href="#" 
            className="flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-secondary transition-colors"
            data-testid="nav-security-analysis"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>تحلیل امنیتی</span>
          </a>
          <a 
            href="#" 
            className="flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-secondary transition-colors"
            data-testid="nav-conceptual-map"
          >
            <Network className="w-5 h-5" />
            <span>نقشه مفهومی</span>
          </a>
        </div>
        
        <div className="mt-8">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">پروتکل‌ها</h3>
          <div className="space-y-1">
            {protocols.map((protocol) => (
              <div key={protocol.name} className="flex items-center space-x-2 space-x-reverse p-2 text-sm">
                <div className={`w-2 h-2 ${protocol.color} rounded-full`}></div>
                <span>{protocol.name}</span>
              </div>
            ))}
          </div>
        </div>
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3 space-x-reverse p-3 bg-secondary rounded-lg">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="text-sm">
            <div>کاربر تخصصی</div>
            <div className="text-muted-foreground">آنلاین</div>
          </div>
        </div>
      </div>
    </div>
  );
}
