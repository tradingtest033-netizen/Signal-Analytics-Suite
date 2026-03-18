import { useState, useEffect, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Radio,
  Settings2,
  Bell,
  Search,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LayoutProps {
  children: ReactNode;
}

const LS_REAL = "deriv_real_token";
const LS_DEMO = "deriv_demo_token";

export function Layout({ children }: LayoutProps) {
  const [location, navigate] = useLocation();
  const [loginid, setLoginid] = useState("");
  const [isVirtual, setIsVirtual] = useState(false);

  useEffect(() => {
    const r = localStorage.getItem(LS_REAL);
    const d = localStorage.getItem(LS_DEMO);
    if (r) { setLoginid("Real Account"); setIsVirtual(false); }
    else if (d) { setLoginid("Demo Account"); setIsVirtual(true); }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(LS_REAL);
    localStorage.removeItem(LS_DEMO);
    navigate("/login");
  };

  const navItems = [
    { href: "/",        label: "Dashboard",    icon: LayoutDashboard },
    { href: "/deriv",   label: "Live Trading", icon: Radio },
    { href: "/settings", label: "Settings",    icon: Settings2 },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden relative">
      {/* Background ambient */}
      <div className="absolute top-0 left-[20%] w-[500px] h-[500px] bg-violet-500/8 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-[10%] w-[600px] h-[600px] bg-amber-500/6 rounded-full blur-[150px] pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none z-0"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/grid-bg.png)`, backgroundSize: "cover" }}
      />

      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col border-r border-white/5 bg-[#060918]/90 backdrop-blur-xl z-10 hidden md:flex">
        {/* Logo */}
        <div className="px-5 py-5 flex items-center gap-3 border-b border-white/5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-amber-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5">
              <path d="M3 10L10 3l7 7-7 7-7-7z" fill="white" fillOpacity={0.9} />
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: "'Orbitron', sans-serif" }} className="text-[13px] leading-tight font-black tracking-tight text-white">
              Money<span className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Matrix</span><span className="text-amber-400 text-[10px]">ai</span>
            </h1>
            <p className="text-[8px] text-gray-500 uppercase tracking-[0.15em] font-mono">Pro Analytics Suite</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group ${
                  isActive
                    ? "bg-violet-500/15 text-violet-300 border border-violet-500/25"
                    : "text-gray-500 hover:text-gray-200 hover:bg-white/4 border border-transparent"
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-violet-400" : "text-gray-500 group-hover:text-gray-300"}`} />
                <span className="font-medium text-sm">{item.label}</span>
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-400 shadow-[0_0_6px_rgba(167,139,250,0.9)]" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer — account info + logout */}
        <div className="p-3 border-t border-white/5">
          <div className="rounded-xl p-3 border border-white/6 bg-white/[0.02]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${isVirtual ? "bg-amber-500/20" : "bg-violet-500/20"}`}>
                <span className={`font-bold text-xs ${isVirtual ? "text-amber-300" : "text-violet-300"}`}>
                  {isVirtual ? "D" : "R"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{loginid || "Connected"}</p>
                <p className={`text-[10px] truncate ${isVirtual ? "text-amber-500" : "text-emerald-500"}`}>
                  {isVirtual ? "Demo / Virtual" : "Live Trading"}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full h-7 text-[11px] rounded-lg border border-white/8 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 text-gray-400 transition-all flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3 h-3" />Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 z-10 relative">
        <header className="h-14 flex items-center justify-between px-5 border-b border-white/5 bg-[#060918]/70 backdrop-blur-md sticky top-0 z-20">
          <div className="hidden md:flex items-center gap-3 flex-1">
            <div className="relative max-w-sm w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <Input
                placeholder="Search strategies, markets..."
                className="pl-8 bg-white/4 border-white/6 rounded-full h-8 text-xs text-gray-300 placeholder:text-gray-600 focus-visible:ring-violet-500/20"
              />
            </div>
          </div>

          {/* Mobile logo */}
          <div className="flex items-center gap-2 md:hidden">
            <h1 style={{ fontFamily: "'Orbitron', sans-serif" }} className="text-[12px] font-black text-white">
              Money<span className="bg-gradient-to-r from-violet-400 to-amber-400 bg-clip-text text-transparent">Matrix</span><span className="text-amber-400 text-[9px]">ai</span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-gray-500 mr-2">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                System Active
              </span>
              <span className="text-gray-600">|</span>
              <LiveClock />
            </div>
            <Button variant="ghost" size="icon" className="relative h-8 w-8 rounded-full bg-white/4 border border-white/6">
              <Bell className="w-4 h-4 text-gray-400" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-violet-400 rounded-full" />
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

function LiveClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toUTCString().slice(17, 25) + " UTC");
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{time}</span>;
}
