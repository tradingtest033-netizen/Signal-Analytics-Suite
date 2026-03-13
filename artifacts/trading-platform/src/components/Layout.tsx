import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  LineChart, 
  Zap, 
  FlaskConical, 
  Activity,
  Menu,
  Bell,
  Search,
  Radio,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/markets", label: "Markets", icon: LineChart },
    { href: "/signals", label: "AI Signals", icon: Zap },
    { href: "/backtest", label: "Backtesting", icon: FlaskConical },
    { href: "/performance", label: "Performance", icon: Activity },
    { href: "/deriv", label: "Deriv Trading", icon: Radio },
    { href: "/settings", label: "Settings", icon: Settings2 },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden relative">
      {/* Background ambient light */}
      <div className="absolute top-0 left-[20%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-[10%] w-[600px] h-[600px] bg-accent/10 rounded-full blur-[150px] pointer-events-none" />
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" 
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/grid-bg.png)`, backgroundSize: 'cover' }}
      />

      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col border-r border-border/50 bg-sidebar/80 backdrop-blur-xl z-10 hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 p-2">
             <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight text-foreground">Nexus<span className="text-primary">Trade</span></h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Terminal v2.4</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                  ${isActive 
                    ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent'}
                `}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground transition-colors'}`} />
                <span className="font-medium text-sm">{item.label}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(0,229,255,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mt-auto">
          <div className="bg-secondary/50 rounded-xl p-4 border border-border/50 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <span className="font-bold text-sm">JS</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-foreground">Pro Account</p>
                <p className="text-xs text-muted-foreground truncate">Live Trading</p>
              </div>
            </div>
            <Link href="/settings">
              <Button variant="outline" className="w-full h-8 text-xs border-white/10 hover:bg-white/10">Settings</Button>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 z-10 relative">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border/50 bg-background/50 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4 md:hidden">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="font-display font-bold text-lg">Nexus<span className="text-primary">Trade</span></h1>
          </div>
          
          <div className="hidden md:flex items-center gap-4 flex-1">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search assets, strategies..." 
                className="pl-9 bg-secondary/30 border-white/5 focus-visible:ring-primary/20 rounded-full h-10 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-4 mr-4 text-sm font-mono text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                System Active
              </div>
              <span>|</span>
              <span>18:42:05 UTC</span>
            </div>
            <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full bg-secondary/30 hover:bg-secondary/50 border border-white/5">
              <Bell className="w-5 h-5 text-foreground" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full ring-2 ring-background"></span>
            </Button>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth">
          {children}
        </div>
      </main>
    </div>
  );
}
