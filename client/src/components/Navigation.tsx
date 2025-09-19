import { Link, useLocation } from "wouter";
import { Shield, BarChart3, Wrench, Target, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

const Navigation = () => {
  const [location] = useLocation();

  const navItems = [
    {
      href: "/",
      label: "داشبورد",
      icon: BarChart3,
      active: location === "/"
    },
    {
      href: "/analysis", 
      label: "تحلیل تکنولوژی",
      icon: Brain,
      active: location === "/analysis"
    },
    {
      href: "/tools",
      label: "ابزارهای تشخیص",
      icon: Wrench,
      active: location === "/tools"
    }
  ];

  return (
    <nav className="bg-card border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="flex items-center justify-center w-10 h-10 bg-primary/10 rounded-lg">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">رهیاب</h1>
              <p className="text-xs text-muted-foreground">سامانه تحلیل ضد-سانسور</p>
            </div>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-2 space-x-reverse">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={item.active ? "default" : "ghost"}
                  className="flex items-center space-x-2 space-x-reverse"
                  data-testid={`nav-${item.href.slice(1) || 'dashboard'}`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Button>
              </Link>
            ))}
          </div>

          {/* Status Indicator */}
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="flex items-center space-x-2 space-x-reverse">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-muted-foreground">فعال</span>
            </div>
            <div className="flex items-center justify-center w-8 h-8 bg-secondary rounded-full">
              <Target className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;