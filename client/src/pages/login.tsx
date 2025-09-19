import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, LogIn, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { LoginForm } from "@/types/rahyab";

const loginSchema = z.object({
  username: z.string().min(1, "نام کاربری الزامی است"),
  password: z.string().min(1, "رمز عبور الزامی است")
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { login, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "mgr",
      password: "8679"
    }
  });

  const onSubmit = async (data: LoginForm) => {
    setIsSubmitting(true);
    setError("");
    
    try {
      const result = await login(data);
      
      if (result.success) {
        toast({
          title: "ورود موفقیت‌آمیز",
          description: "خوش آمدید! به داشبورد منتقل می‌شوید...",
        });
        
        // Redirect to dashboard after successful login
        setTimeout(() => {
          setLocation("/");
        }, 1000);
      } else {
        setError(result.error || "خطا در ورود");
      }
    } catch (error) {
      setError("خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.");
      console.error("Login error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = authLoading || isSubmitting;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">سامانه رهیاب</h1>
          <p className="text-muted-foreground">سامانه تحلیل هوشمند ضد-سانسور</p>
          <div className="mt-4 p-3 bg-secondary/50 border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">
              کاربر پیشفرض: <span className="font-mono text-foreground">mgr</span>
            </p>
            <p className="text-sm text-muted-foreground">
              رمز عبور: <span className="font-mono text-foreground">8679</span>
            </p>
          </div>
        </div>

        {/* Login Form */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-lg">
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">نام کاربری</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="نام کاربری خود را وارد کنید"
                        className="bg-input border-border text-foreground placeholder-muted-foreground"
                        data-testid="input-username"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">رمز عبور</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          placeholder="رمز عبور خود را وارد کنید"
                          className="bg-input border-border text-foreground placeholder-muted-foreground pl-12"
                          data-testid="input-password"
                          disabled={isLoading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                disabled={isLoading}
                data-testid="button-login"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2 space-x-reverse">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>در حال ورود...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2 space-x-reverse">
                    <LogIn className="w-5 h-5" />
                    <span>ورود</span>
                  </div>
                )}
              </Button>
            </form>
          </Form>

          {/* System Info */}
          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-sm text-muted-foreground">
              سامانه تحلیل هوشمند ضد-سانسور با رویکرد adversarial
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              نسخه پیشفرض با کاربر مدیریتی
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-sm text-muted-foreground">
            سامانه تحلیل هوشمند ضد-سانسور RAH-YAB
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            تمامی حقوق محفوظ است
          </p>
        </div>
      </div>
    </div>
  );
}