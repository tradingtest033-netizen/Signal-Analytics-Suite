import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ReactNode } from "react";
import NotFound from "@/pages/not-found";

import Dashboard from "./pages/Dashboard";
import DerivPage from "./pages/Deriv";
import SettingsPage from "./pages/Settings";
import LoginPage from "./pages/Login";
import MarketsPage from "./pages/Markets";
import SignalsPage from "./pages/Signals";
import BacktestPage from "./pages/Backtest";
import PerformancePage from "./pages/Performance";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    }
  }
});

function isAuthenticated() {
  return !!(localStorage.getItem("deriv_real_token") || localStorage.getItem("deriv_demo_token"));
}

function AuthGuard({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  if (!isAuthenticated() && location !== "/login") {
    return <Redirect to="/login" />;
  }
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/">
        {() => <AuthGuard><Dashboard /></AuthGuard>}
      </Route>
      <Route path="/deriv">
        {() => <AuthGuard><DerivPage /></AuthGuard>}
      </Route>
      <Route path="/settings">
        {() => <AuthGuard><SettingsPage /></AuthGuard>}
      </Route>
      <Route path="/markets">
        {() => <AuthGuard><MarketsPage /></AuthGuard>}
      </Route>
      <Route path="/signals">
        {() => <AuthGuard><SignalsPage /></AuthGuard>}
      </Route>
      <Route path="/backtest">
        {() => <AuthGuard><BacktestPage /></AuthGuard>}
      </Route>
      <Route path="/performance">
        {() => <AuthGuard><PerformancePage /></AuthGuard>}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
