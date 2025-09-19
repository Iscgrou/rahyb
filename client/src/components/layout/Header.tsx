import { Settings, Bell } from "lucide-react";

export default function Header() {
  return (
    <header className="bg-card border-b border-border p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 space-x-reverse">
          <h2 className="text-lg font-semibold">تحلیل عمیق و مهندسی راه‌حل</h2>
          <div className="flex items-center space-x-2 space-x-reverse text-sm text-muted-foreground">
            <div className="w-2 h-2 bg-chart-3 rounded-full processing-animation"></div>
            <span>Gemini 2.5 Pro + Flash</span>
          </div>
        </div>
        <div className="flex items-center space-x-3 space-x-reverse">
          <button 
            className="p-2 hover:bg-secondary rounded-lg transition-colors" 
            data-testid="button-settings"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button 
            className="p-2 hover:bg-secondary rounded-lg transition-colors" 
            data-testid="button-notifications"
          >
            <Bell className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
