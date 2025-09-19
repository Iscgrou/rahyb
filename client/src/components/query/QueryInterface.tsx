import { useState } from "react";
import { Send } from "lucide-react";
import { useRAHYAB } from "@/hooks/use-rahyab";
import { QueryOptions } from "@/types/rahyab";
import { useToast } from "@/hooks/use-toast";

export default function QueryInterface() {
  const { submitQuery } = useRAHYAB();
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [options, setOptions] = useState<QueryOptions>({
    searchLevel: "deep",
    adversarialMode: true,
    deepSearch: true
  });

  const handleSubmit = async () => {
    if (!content.trim()) {
      toast({
        title: "خطا",
        description: "لطفاً سوال خود را وارد کنید",
        variant: "destructive"
      });
      return;
    }

    if (content.length < 10) {
      toast({
        title: "خطا", 
        description: "سوال باید حداقل ۱۰ کاراکتر باشد",
        variant: "destructive"
      });
      return;
    }

    try {
      await submitQuery.mutateAsync({
        content,
        ...options
      });
      
      toast({
        title: "موفقیت",
        description: "پردازش سوال شما آغاز شد",
      });
      
      setContent("");
    } catch (error) {
      toast({
        title: "خطا",
        description: "خطا در ارسال سوال. لطفاً دوباره تلاش کنید.",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSubmit();
    }
  };

  return (
    <div className="bg-card border-b border-border p-6">
      <div className="max-w-4xl mx-auto">
        <div className="relative">
          <textarea 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyPress}
            className="w-full bg-input border border-border rounded-lg p-4 pr-12 text-foreground placeholder-muted-foreground resize-none focus:ring-2 focus:ring-ring focus:border-transparent terminal-font"
            rows={3}
            placeholder="سوال تخصصی خود را درباره V2Ray، Xray، یا مسائل ضد-سانسور مطرح کنید..."
            data-testid="input-query"
          />
          <button 
            onClick={handleSubmit}
            disabled={submitQuery.isPending || !content.trim()}
            className="absolute left-4 bottom-4 p-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed" 
            data-testid="button-submit-query"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center space-x-4 space-x-reverse">
            <label className="flex items-center space-x-2 space-x-reverse text-sm">
              <input 
                type="checkbox" 
                checked={options.adversarialMode}
                onChange={(e) => setOptions(prev => ({ ...prev, adversarialMode: e.target.checked }))}
                className="rounded border-border bg-input"
                data-testid="checkbox-adversarial-mode"
              />
              <span>ذهنیت تخاصمی</span>
            </label>
            <label className="flex items-center space-x-2 space-x-reverse text-sm">
              <input 
                type="checkbox" 
                checked={options.deepSearch}
                onChange={(e) => setOptions(prev => ({ ...prev, deepSearch: e.target.checked }))}
                className="rounded border-border bg-input"
                data-testid="checkbox-deep-search"
              />
              <span>جستجوی عمیق</span>
            </label>
            <select 
              value={options.searchLevel}
              onChange={(e) => setOptions(prev => ({ ...prev, searchLevel: e.target.value as "fast" | "medium" | "deep" }))}
              className="bg-input border border-border rounded px-3 py-1 text-sm"
              data-testid="select-search-level"
            >
              <option value="deep">سطح تحلیل: عمیق</option>
              <option value="medium">سطح تحلیل: متوسط</option>
              <option value="fast">سطح تحلیل: سریع</option>
            </select>
          </div>
          <div className="text-sm text-muted-foreground">
            دسترسی به پایگاه دانش: <span className="text-chart-3">فعال</span>
          </div>
        </div>
      </div>
    </div>
  );
}
