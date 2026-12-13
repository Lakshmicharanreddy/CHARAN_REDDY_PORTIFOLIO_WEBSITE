import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import "./index.css";

const GatewayPage = lazy(() =>
  import("./components/gateway/GatewayPage").then((mod) => ({
    default: mod.GatewayPage,
  }))
);
const ImmersiveExperience = lazy(() =>
  import("./components/experience/ImmersiveExperience").then((mod) => ({
    default: mod.ImmersiveExperience,
  }))
);
const IntelligencePortfolioShell = lazy(() =>
  import("./components/intelligence/IntelligencePortfolioShell").then((mod) => ({
    default: mod.IntelligencePortfolioShell,
  }))
);
const RetailFlowCaseStudyPage = lazy(() =>
  import("./components/intelligence/RetailFlowCaseStudyPage").then((mod) => ({
    default: mod.RetailFlowCaseStudyPage,
  }))
);
const AdminResumePage = lazy(() =>
  import("./components/admin/AdminResumePage").then((mod) => ({
    default: mod.AdminResumePage,
  }))
);

type AppRoute =
  | "/"
  | "/experience"
  | "/intelligence-output"
  | "/case-study/retailflow"
  | "/admin";

function normalizePathname(rawPath: string): AppRoute {
  const path = rawPath.replace(/\/+$/, "") || "/";
  if (path === "/experience") return "/experience";
  if (path === "/intelligence-output") return "/intelligence-output";
  if (path === "/case-study/retailflow") return "/case-study/retailflow";
  if (path === "/admin") return "/admin";
  return "/";
}

function getCurrentRoute(): AppRoute {
  if (typeof window === "undefined") return "/";
  return normalizePathname(window.location.pathname);
}

/**
 * Lightweight top-level route shell for INSIDE THE MIND.
 * Route components and Three.js canvases are code-split so direct portfolio
 * visitors do not download Three.js bundles.
 */
export default function App() {
  const [route, setRoute] = useState<AppRoute>(getCurrentRoute);

  const navigate = useCallback((nextPath: AppRoute) => {
    const normalized = normalizePathname(nextPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, "", normalized);
    }
    setRoute(normalized);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getCurrentRoute());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const fallbackBg =
    route === "/intelligence-output" ||
    route === "/case-study/retailflow" ||
    route === "/admin"
      ? "bg-[#FAF8F4]"
      : "bg-[#0c1324]";

  return (
    <Suspense
      fallback={<div className={`min-h-screen w-full ${fallbackBg}`} aria-hidden="true" />}
    >
      {route === "/admin" ? (
        <AdminResumePage />
      ) : route === "/case-study/retailflow" ? (
        <RetailFlowCaseStudyPage
          onReturnToGateway={() => navigate("/")}
          onBackToPortfolio={() => navigate("/intelligence-output")}
          onReturnToBrain={() => navigate("/experience")}
        />
      ) : route === "/intelligence-output" ? (
        <IntelligencePortfolioShell
          onReturnToGateway={() => navigate("/")}
          onReturnToBrain={() => navigate("/experience")}
        />
      ) : route === "/experience" ? (
        <ImmersiveExperience onReturnToGateway={() => navigate("/")} />
      ) : (
        <GatewayPage onNavigate={navigate} />
      )}
    </Suspense>
  );
}
