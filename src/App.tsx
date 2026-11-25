import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useSyncExternalStore,
  lazy,
  Suspense,
} from "react";
import { motion } from "motion/react";
import { TimelineController } from "./engine/TimelineController";
import "./index.css";

const ExperienceCanvas = lazy(() =>
  import("./components/ExperienceCanvas").then((mod) => ({
    default: mod.ExperienceCanvas,
  }))
);

type SceneId = "0" | "1" | "2" | "3" | "4";

const SCENE_HEIGHT = 100;
const stages = ["00 INTRO", "01 BRONZE", "02 SILVER", "03 GOLD", "04 ENDPOINT"];

export default function App() {
  const [currentScene, setCurrentScene] = useState<SceneId>("0");
  const [isScrolling, setIsScrolling] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const timeline = useMemo(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return new TimelineController(prefersReduced);
  }, []);

  // Discrete UI state subscription only (no per-frame React re-renders)
  const timelineState = useSyncExternalStore(
    timeline.subscribe,
    timeline.getSnapshot
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => timeline.setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      timeline.dispose();
    };
  }, [timeline]);

  useEffect(() => {
    const handleScroll = () => {
      if (isScrolling) return;
      setIsScrolling(true);

      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const totalHeight = SCENE_HEIGHT * 5;
      const scrollPercent = scrollTop / totalHeight;

      let newScene: SceneId = "0";
      if (scrollPercent >= 0.8) newScene = "4";
      else if (scrollPercent >= 0.6) newScene = "3";
      else if (scrollPercent >= 0.4) newScene = "2";
      else if (scrollPercent >= 0.2) newScene = "1";
      else newScene = "0";

      setCurrentScene(newScene);
      setIsScrolling(false);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isScrolling]);

  const gotoScene = (scene: SceneId) => {
    const targetY = Number.parseInt(scene, 10) * SCENE_HEIGHT;
    window.scrollTo({
      top: targetY,
      behavior: "smooth",
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    const id = Date.now();
    setToasts((prev) => [...prev, { id, text: `${label} copied` }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2000);
  };

  return (
    <div
      ref={scrollRef}
      style={{ height: `${SCENE_HEIGHT * 5}vh` }}
      className="scroll-smooth"
      data-active-stage={timelineState.activeStageId}
      data-webgl={webglAvailable ? "active" : "fallback"}
    >
      <Suspense fallback={null}>
        <ExperienceCanvas
          timeline={timeline}
          onWebGLUnavailable={() => setWebglAvailable(false)}
        />
      </Suspense>
      {/* Scroll wayfinding rail */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50 flex space-x-2">
        {stages.map((stage) => (
          <button
            key={stage}
            onClick={() => gotoScene(stage.split(" ")[0] as SceneId)}
            className={`px-3 py-1 rounded text-sm font-medium ${
              currentScene === stage.split(" ")[0]
                ? "bg-amber-600 text-white"
                : "hover:bg-amber-100 text-amber-400"
            }`}
          >
            {stage}
          </button>
        ))}
      </div>

      {/* Visual spine SVG */}
      <svg
        className="fixed left-1/2 -translate-x-1/2 bottom-1/2 -translate-y-1/2 w-96 h-96 opacity-0 opacity-20"
        viewBox="0 0 100 100"
      >
        <defs>
          <linearGradient id="spineGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F59E0B" />
            <stop offset="100%" stop-color="#FBBF24" />
          </linearGradient>
        </defs>
        <path
          d="M25 25 Q50 10 75 25 T50 75 Q25 50 25 25"
          stroke="url(#spineGradient)"
          strokeWidth={3}
          fill="none"
        />
      </svg>

      {/* Scene 0: Welcome & Portrait */}
      <section
        className="scene-0 min-h-[100vh] flex flex-col items-center justify-center relative bg-[var(--obsidian)] overflow-hidden"
        id="scene-0"
      >
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 bottom-0">
            <div className="absolute top-0 left-0 right-0">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--charcoal)]"></div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <img
              src="/images/charan-hero.png"
              alt="N. Lakshmi Charan Reddy"
              className="max-w-sm w-full h-auto rounded-full border-4 border-[var(--charcoal)] shadow-2xl shadow-black"
            />
          </motion.div>
        </div>

        <div className="absolute -bottom-4 -left-4 w-64 h-64 rounded-full blur-2xl opacity-70" style={{ background: "radial-gradient(circle at 30% 20%, var(--amber), transparent 50%)" }} />

        <motion.p
          className="text-xs font-medium tracking-widest text-amber-400 mb-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          DATA ENGINEER & ANALYTICS BUILDER
        </motion.p>

        <motion.h1
          className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
        >
          Turning Raw Data Into Decisions That Matter.
        </motion.h1>

        <motion.p
          className="text-lg text-amber-300 mb-12 max-w-2xl text-center"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.7 }}
        >
          Hi, I&apos;m N. Lakshmi Charan Reddy — step into my medallion pipeline to explore my story, engineering stack, and builds.
        </motion.p>

        <motion.p
          className="text-sm text-amber-400 mb-20"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          SCROLL TO INGEST BRONZE LAYER ↓
        </motion.p>
      </section>

      {/* Scene 1: 01 BRONZE - About Me */}
      <section
        className="scene-1 min-h-[100vh] flex flex-col items-center justify-center relative bg-[var(--obsidian)] overflow-hidden pb-20"
        id="scene-1"
      >
        <header className="text-center mb-12">
          <motion.h2
            className="text-2xl font-bold text-[var(--bronze)] tracking-wider"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            01 BRONZE // RAW_HUMAN_INPUT
          </motion.h2>
          <motion.h3
            className="text-xl mt-2 text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7 }}
          >
            Where The Signal Begins
          </motion.h3>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl w-full px-4">
          <div className="bg-[var(--charcoal)] rounded-2xl p-6 border border-[var(--bronze]/20) animate-fade-in-up">
            <h4 className="text-xl font-semibold text-[var(--bronze)] mb-4">Origin & Journey</h4>
            <ul className="list-disc list-inside space-y-2 text-white">
              <li>From Rangampalli (near Reddipalli), Tirupati district, Andhra Pradesh</li>
              <li>Final-year B.Tech in CSE (Data Science & AI) at Dr. M.G.R. Educational and Research Institute, Chennai</li>
            </ul>
          </div>
          <div className="bg-[var(--charcoal)] rounded-2xl p-6 border border-[var(--bronze]/20) animate-fade-in-up">
            <h4 className="text-xl font-semibold text-[var(--bronze)] mb-4">Why Data</h4>
            <p className="text-white">
              Driven by taking raw numbers—like demographic birth and death rate trends—and turning them into clear, meaningful conclusions about what is changing and why.
            </p>
          </div>
        </div>

        <div className="mt-8 w-full max-w-md px-4">
          <button
            id="inspect-toggle"
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 border-amber/30 bg-[var(--charcoal)] hover:border-amber hover:bg-amber/10 transition-colors text-sm font-medium text-amber"
          >
            Inspect Raw Payload (raw_profile.json)
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {drawerOpen && (
            <div className="mt-4 bg-[var(--charcoal)] rounded-xl p-6 border border-2 border-amber/20 animate-fade-in-up">
              <h5 className="text-sm font-medium text-amber mb-4">Raw Profile</h5>
              <div className="overflow-x-auto">
                <pre className="text-xs font-mono text-amber-400 bg-[var(--obsidian)] p-4 rounded overflow-x-auto">
{`{
  "hobbies": ["playing cricket", "deep-dive podcasts", "learning conversations"],
  "favorites": {
    "cricketer": "Rohit Sharma",
    "actor": "Jr. NTR"
  }
}`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Scene 2: 02 SILVER - Cleaned & Structured */}
      <section
        className="scene-2 min-h-[100vh] flex flex-col items-center justify-center relative bg-[var(--obsidian)] overflow-hidden pb-20"
        id="scene-2"
      >
        <header className="text-center mb-12">
          <motion.h2
            className="text-2xl font-bold text-[var(--silver-cyan)] tracking-wider"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            02 SILVER // VALIDATED_SCHEMA
          </motion.h2>
          <motion.h3
            className="text-xl mt-2 text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7 }}
          >
            Foundation & Engineering Stack
          </motion.h3>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl w-full px-4">
          <div className="bg-[var(--charcoal)] rounded-2xl p-6 border border-[var(--silver]/20) animate-fade-in-up">
            <h4 className="text-xl font-semibold text-[var(--silver-cyan)] mb-4">Academic & Experience Timeline</h4>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-full bg-[var(--silver-cyan)] flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-[var(--obsidian)]">B.Tech</span>
                </div>
                <div>
                  <p className="font-medium text-white">B.Tech CSE (Data Science & AI)</p>
                  <p className="text-[var(--muted-foreground)] text-sm">Dr. M.G.R. Educational and Research Institute (2023–2027)</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 mt-4">
                <div className="w-8 h-8 rounded-full bg-[var(--amber)] flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-[var(--obsidian)]">Intern</span>
                </div>
                <div>
                  <p className="font-medium text-white">Data Analyst Intern</p>
                  <p className="text-[var(--muted-foreground)] text-sm">Various organizations</p>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-[var(--charcoal)] rounded-2xl p-6 border border-[var(--silver]/20) animate-fade-in-up">
            <h4 className="text-xl font-semibold text-[var(--silver-cyan)] mb-4">Tech Stack</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
              {["Databricks", "PySpark", "dbt", "ETL/ELT", "Medallion Architecture", "Power BI", "SQL", "Excel", "Python", "Java", "C"].map((item) => (
                <button
                  key={item}
                  className="px-4 py-2 rounded-full text-sm font-medium bg-[var(--silver-cyan)]/20 text-[var(--silver-cyan)] hover:bg-[var(--silver-cyan)] transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Scene 3: 03 GOLD - Curated Outputs */}
      <section
        className="scene-3 min-h-[100vh] flex flex-col items-center justify-center relative bg-[var(--obsidian)] overflow-hidden pb-20"
        id="scene-3"
      >
        <header className="text-center mb-12">
          <motion.h2
            className="text-2xl font-bold text-[var(--gold)] tracking-wider"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            03 GOLD // CURATED_OUTPUTS
          </motion.h2>
          <motion.h3
            className="text-xl mt-2 text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7 }}
          >
            Production Pipelines & Analytics
          </motion.h3>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl w-full px-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-[var(--charcoal)] rounded-2xl p-8 border border-[var(--gold]/30] relative overflow-hidden animate-fade-in-up"
            >
              <div className="absolute inset-0 bg-[var(--gold]/10 opacity-0 transition-opacity duration-500 hover:opacity-100 hover:bg-[var(--gold]/20]">
                <div className="absolute top-4 left-4">
                  <span className="text-xs font-medium bg-[var(--obsidian)] text-[var(--gold)] px-2 py-1 rounded">AWAITING DEPLOYMENT</span>
                </div>
              </div>
              <h4 className="text-xl font-medium text-[var(--gold)] mb-2">Pipeline Slot {i}</h4>
              <p className="text-[var(--muted-foreground)] mb-4">
                Ready for project injection. Configured with medallion architecture best practices.
              </p>
              <button className="w-full py-3 rounded-xl bg-[var(--gold]/10] text-[var(--gold)] hover:bg-[var(--gold]] transition-colors text-sm font-medium">
                View Details
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Scene 4: 04 ENDPOINT - Connect */}
      <section
        className="scene-4 min-h-[100vh] flex flex-col items-center justify-center relative bg-[var(--obsidian)] overflow-hidden pb-20"
        id="scene-4"
      >
        <header className="text-center mb-12">
          <motion.h2
            className="text-2xl font-bold text-[var(--gold)] tracking-wider"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            04 ENDPOINT // ESTABLISH_CONNECTION
          </motion.h2>
          <motion.h3
            className="text-xl mt-2 text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7 }}
          >
            Let&apos;s Build Something Meaningful
          </motion.h3>
        </header>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 max-w-2xl justify-center px-4">
          <button
            id="linkedin-btn"
            aria-label="LinkedIn profile"
            onClick={() => window.open("https://www.linkedin.com/in/nagireddy-lakshmi-charan-reddy-812309303/", "_blank")}
            className="group flex flex-col items-center px-5 py-4 rounded-2xl border-2 border-transparent bg-[var(--charcoal)] hover:border-[var(--gold]] hover:bg-[var(--gold]/10] transition-colors text-[var(--gold)] text-sm font-medium"
          >
            <svg className="w-6 h-6 mb-2 group-hover:text-amber-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>LinkedIn</span>
          </button>

          <button
            id="github-btn"
            aria-label="GitHub profile"
            onClick={() => window.open("https://github.com/Lakshmicharanreddy/", "_blank")}
            className="group flex flex-col items-center px-5 py-4 rounded-2xl border-2 border-transparent bg-[var(--charcoal)] hover:border-[var(--gold]] hover:bg-[var(--gold]/10] transition-colors text-[var(--gold)] text-sm font-medium"
          >
            <svg className="w-6 h-6 mb-2 group-hover:text-amber-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 13l5 5 5-5M3 8l5 5 5-5M3 3l18 18M9 18V5l12-2v11M5 3v4h14V3H5zm4 12a2 2 0 100-4 2 2 0 000 4z" />
            </svg>
            <span>GitHub</span>
          </button>

          <button
            id="email-btn"
            aria-label="Copy email"
            onClick={() => copyToClipboard("nagireddylakshmicharan@gmail.com", "Email")}
            className="group flex flex-col items-center px-5 py-4 rounded-2xl border-2 border-transparent bg-[var(--charcoal)] hover:border-[var(--gold]] hover:bg-[var(--gold]/10] transition-colors text-[var(--gold)] text-sm font-medium"
          >
            <svg className="w-6 h-6 mb-2 group-hover:text-amber-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>Email</span>
          </button>

          <button
            id="phone-btn"
            aria-label="Copy phone"
            onClick={() => copyToClipboard("+91 9398840472", "Phone")}
            className="group flex flex-col items-center px-5 py-4 rounded-2xl border-2 border-transparent bg-[var(--charcoal)] hover:border-[var(--gold]] hover:bg-[var(--gold]/10] transition-colors text-[var(--gold)] text-sm font-medium"
          >
            <svg className="w-6 h-6 mb-2 group-hover:text-amber-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3a2 2 0 012 2v5a2 2 0 01-2 2h-3l-4-4a2 2 0 01-2-2V5zM9 10v10m11 0v-3m-3 3h3m-3-3H6m3.28-.28l2.72 2.72M5.34 5.34l2.24 2.24m8.66 8.66l-.72-.72m-5.28 5.28l-2.24-2.24M1 15l.36 3.3a2 2 0 01-.06 2.94l-.27.16a6 6 0 007.65 6.23l2.17-1.08a.75.75 0 01-.12-.04l-2.43-.77a3.033 3.033 0 01-.98-2.06l-.16-.65a2.008 2.008 0 01-.28-1.08M6.08 3.16l-.6 2.3a2 2 0 11-.8 1.6H2a2 2 0 01-2-2V5a2 2 0 012-2h1.28l.55-2.16a2 2 0 011.97-.99l.12-.05a6 6 0 007.65-6.23l-2.17 1.08a.75.75 0 01.12.04l2.43.77a3.033 3.033 0 01.98 2.06l-.16.65a2.008 2.008 0 01.28 1.08l.6-2.3a2 2 0 011.97.99l-.12.05a6 6 0 00-.17 1.08l-2.17-1.08a.75.75 0 01-.12-.04L11.6 3.08a2 2 0 011.88.99H9a2 2 0 01-2 2v.5z" />
            </svg>
            <span>Phone</span>
          </button>
        </div>

        <div id="toast-container" className="fixed bottom-8 left-1/2 -translate-x-1/2 space-x-4 z-50">
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-[var(--charcoal)] border border-amber/30 rounded-xl px-4 py-2 text-amber-300 text-sm shadow-2xl"
            >
              {t.text}
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}