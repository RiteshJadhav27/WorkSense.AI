"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Eye, EyeOff, Zap, BarChart3, Users, CheckCircle } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("admin@company.com");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "var(--font-sans)" }}>
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 text-white relative overflow-hidden"
        style={{ background: "linear-gradient(145deg, #1e1b4b 0%, #312e81 40%, #4F63D2 100%)" }}>

        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-64 h-64 rounded-full border border-white/30" />
          <div className="absolute top-40 left-40 w-40 h-40 rounded-full border border-white/20" />
          <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full border border-white/30" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Zap size={20} />
            </div>
            <span className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              AI Task Tracker
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-5xl font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>
            Manage your team with
            <span className="block text-transparent bg-clip-text" style={{
              backgroundImage: "linear-gradient(90deg, #a5b4fc, #67e8f9)"
            }}>AI-powered insights</span>
          </h1>
          <p className="text-indigo-200 text-lg leading-relaxed">
            Track tasks, monitor performance, and let AI suggest the best team members for every project.
          </p>

          <div className="space-y-4 pt-4">
            {[
              { icon: BarChart3, text: "Real-time productivity analytics" },
              { icon: Users, text: "Smart team builder with AI recommendations" },
              { icon: CheckCircle, text: "Automated performance scoring" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0">
                  <Icon size={15} />
                </div>
                <span className="text-indigo-100">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-indigo-300 text-sm">
          © 2025 AI Task Tracker. Built with FastAPI + Next.js
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
              style={{ background: "var(--brand-indigo)" }}>
              <Zap size={20} />
            </div>
            <span className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              AI Task Tracker
            </span>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-sm border border-border">
            <h2 className="text-2xl font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>
              Welcome back
            </h2>
            <p className="text-muted-foreground text-sm mb-8">
              Sign in to your account to continue
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm mb-6">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                  placeholder="you@company.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 pr-11 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl text-white font-semibold text-sm disabled:opacity-60 transition-all hover:opacity-90 active:scale-[0.98]"
                style={{ background: "var(--brand-indigo)" }}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <div className="mt-6 p-4 bg-secondary rounded-xl text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-2">Demo credentials:</p>
              <p>Email: <code className="text-primary">admin@company.com</code></p>
              <p>Password: <code className="text-primary">password123</code></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
