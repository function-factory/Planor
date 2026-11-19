import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Timer,
  FileText,
  Settings,
  Music2,
  CalendarCheck,
  Sun,
  Moon,
  Play,
  Pause,
} from "lucide-react";
import {
  HomeTab,
  CalendarTab,
  StudyTab,
  NotesTab,
  SettingsTab,
  Toast,
  useToast,
} from "./components/Tabs";
import { createAutoSnapshot, runAutoDailyBackup } from "./utils/backup";
import MusicWidget from "./components/MusicWidget";
import "./index.css";

const TABS = [
  { id: "home", label: "홈", icon: LayoutDashboard, desc: "오늘의 대시보드" },
  { id: "calendar", label: "캘린더", icon: CalendarIcon, desc: "일정 & 계획" },
  { id: "study", label: "순공", icon: Timer, desc: "집중 타이머" },
  { id: "notes", label: "노트", icon: FileText, desc: "아이디어 & 메모" },
  { id: "settings", label: "설정", icon: Settings, desc: "환경 설정" },
];

function padZ(n) {
  return String(n).padStart(2, "0");
}

function getContrastColor(hexColor) {
  if (!hexColor || !hexColor.startsWith("#")) return "#ffffff";
  const hex = hexColor.replace("#", "");
  const fullHex = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  const r = parseInt(fullHex.substring(0, 2), 16) || 0;
  const g = parseInt(fullHex.substring(2, 4), 16) || 0;
  const b = parseInt(fullHex.substring(4, 6), 16) || 0;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 145 ? "#000000" : "#ffffff";
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [toastMsg, showToast] = useToast();

  // Settings State
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("planor-lang") || "ko";
    } catch {
      return "ko";
    }
  });

  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem("planor-theme-mode") || "system";
    } catch {
      return "system";
    }
  });

  const [accentColor, setAccentColor] = useState(() => {
    try {
      return localStorage.getItem("planor-accent-color") || "#1d1d1f";
    } catch {
      return "#1d1d1f";
    }
  });

  const [bgTone, setBgTone] = useState(() => {
    try {
      return localStorage.getItem("planor-bg-tone") || "default";
    } catch {
      return "default";
    }
  });

  const [fontFamily, setFontFamily] = useState(() => {
    try {
      return localStorage.getItem("planor-font-family") || "pretendard";
    } catch {
      return "pretendard";
    }
  });

  // Music State (Persistent at top level)
  const [musicVisualizerOpen, setMusicVisualizerOpen] = useState(false);
  const [musicActive, setMusicActive] = useState(() => {
    try {
      const s = localStorage.getItem("planor-active-media");
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });
  const [musicPlaying, setMusicPlaying] = useState(false);

  // Study Sessions State lifted for Home Tab statistics
  const [studySessions, setStudySessions] = useState(() => {
    try {
      const s = localStorage.getItem("planor-v2-study");
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  // System Dark Theme Detection
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const effectiveDark =
    themeMode === "system" ? systemDark : themeMode === "dark";

  // Clock for sidebar
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Security & Data Loss Prevention: Auto Snapshot, Auto Daily Backup & Tab Close Guard
  useEffect(() => {
    createAutoSnapshot("세션 시작 자동 보관");
    runAutoDailyBackup();

    const handleBeforeUnload = (e) => {
      try {
        const isRunning = localStorage.getItem("planor-v2-study-running");
        if (isRunning === "true") {
          e.preventDefault();
          e.returnValue = "집중 세션이 진행 중입니다. 페이지를 벗어나시겠습니까?";
          return e.returnValue;
        }
      } catch (err) {
        console.warn("beforeunload error:", err);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Sync settings with DOM and localStorage
  useEffect(() => {
    try {
      localStorage.setItem("planor-lang", lang);
      localStorage.setItem("planor-theme-mode", themeMode);
      localStorage.setItem("planor-accent-color", accentColor);
      localStorage.setItem("planor-bg-tone", bgTone);
      localStorage.setItem("planor-font-family", fontFamily);
    } catch (err) {
      console.warn("Settings sync error:", err);
    }

    const root = document.documentElement;
    root.classList.toggle("dark", effectiveDark);
    root.setAttribute("data-bg-tone", bgTone);

    // Dark mode strict rules: Pure black #000, NO blue accent -> white/near-white
    if (effectiveDark) {
      const darkAccent =
        accentColor === "#111113" || accentColor === "#1d1d1f" || accentColor === "#0071e3"
          ? "#ffffff"
          : accentColor;
      root.style.setProperty("--accent", darkAccent);
      root.style.setProperty("--accent-contrast", getContrastColor(darkAccent));
      root.style.setProperty("--accent-glow", "rgba(255, 255, 255, 0.25)");
      root.style.setProperty("--accent-soft", "rgba(255, 255, 255, 0.12)");
    } else {
      root.style.setProperty("--accent", accentColor);
      root.style.setProperty("--accent-contrast", getContrastColor(accentColor));
      root.style.setProperty("--accent-glow", `${accentColor}33`);
      root.style.setProperty("--accent-soft", `${accentColor}18`);
    }

    // Font stack update
    let fontVal =
      '"Pretendard", -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';
    if (fontFamily === "system") {
      fontVal =
        '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    } else if (fontFamily === "inter") {
      fontVal = '"Inter", -apple-system, BlinkMacSystemFont, sans-serif';
    } else if (fontFamily === "mono") {
      fontVal =
        '"SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace';
    }
    root.style.setProperty("--font-stack", fontVal);
    document.body.style.fontFamily = fontVal;
  }, [effectiveDark, themeMode, accentColor, bgTone, fontFamily, lang]);

  const activeTabData = TABS.find((t) => t.id === activeTab) || TABS[0];

  const DAYS_KR = ["일", "월", "화", "수", "목", "금", "토"];
  const h = padZ(now.getHours());
  const mi = padZ(now.getMinutes());
  const s = padZ(now.getSeconds());
  const dateStr = `${now.getMonth() + 1}월 ${now.getDate()}일 (${DAYS_KR[now.getDay()]})`;

  return (
    <div className="app-shell">
      {/* ── DESKTOP SIDEBAR (Liquid Glass) ── */}
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon-wrap">
            <CalendarCheck size={20} color="var(--text-primary)" />
          </div>
          <div>
            <div className="brand-name">Planor</div>
          </div>
        </div>

        {/* Sidebar Clock */}
        <div className="sidebar-clock-card">
          <div className="sidebar-time">
            {h}:{mi}
            <span className="sidebar-sec">:{s}</span>
          </div>
          <div className="sidebar-date">{dateStr}</div>
        </div>

        {/* Navigation Items */}
        <nav className="sidebar-nav">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className={`sidebar-nav-item ${isActive ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <div className="sidebar-item-icon">
                  <Icon size={19} />
                </div>
                <div className="sidebar-item-texts">
                  <div className="sidebar-item-title">{tab.label}</div>
                  <div className="sidebar-item-desc">{tab.desc}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Music Mini Player Bar (Apple Glass Style) */}
        <div className="sidebar-bottom-actions">
          <div
            className="sidebar-music-pill"
            onClick={() => setMusicVisualizerOpen(true)}
            title="클릭하여 전체화면 비주얼라이저 열기"
          >
            <div className={`music-pill-status ${musicPlaying ? "playing" : ""}`} />
            <div style={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {musicActive ? musicActive.title : "재생 중인 음악 없음"}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {musicActive ? (musicActive.artist || "Planor Music") : "클릭하여 재생하기"}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 2 }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="music-quick-btn"
                onClick={() => setMusicPlaying(!musicPlaying)}
                title={musicPlaying ? "일시정지" : "재생"}
              >
                {musicPlaying ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
              </button>
              <button
                type="button"
                className="music-quick-btn"
                onClick={() => setMusicVisualizerOpen(true)}
                title="비주얼라이저 열기"
              >
                <Music2 size={13} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="app-main">
        {/* Top Liquid Glass Header */}
        <header className="top-header">
          <div className="header-left">
            <div className="header-title-wrap">
              <div className="header-title">{activeTabData.label}</div>
              <div className="header-subtitle">{activeTabData.desc}</div>
            </div>
          </div>

          <div className="header-right">
            {/* Quick Dark Mode Toggle */}
            <button
              className="header-btn"
              onClick={() => setThemeMode(effectiveDark ? "light" : "dark")}
              title={effectiveDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
            >
              {effectiveDark ? <Sun size={15} /> : <Moon size={15} />}
              <span>{effectiveDark ? "라이트" : "다크"}</span>
            </button>

            {/* Music Button */}
            <button
              className={`header-btn ${musicPlaying ? "music-active" : ""}`}
              onClick={() => setMusicVisualizerOpen(true)}
              title="음악 재생 창 열기"
            >
              {musicPlaying ? (
                <div className="mini-equalizer">
                  <div className="eq-bar" />
                  <div className="eq-bar" />
                  <div className="eq-bar" />
                </div>
              ) : (
                <Music2 size={15} />
              )}
              <span>{musicPlaying ? "음악 재생 중" : "음악 재생"}</span>
            </button>
          </div>
        </header>

        {/* Tab Body Container */}
        <div className="main-container">
          {activeTab === "home" && (
            <HomeTab
              studySessions={studySessions}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "calendar" && <CalendarTab showToast={showToast} />}

          {activeTab === "study" && (
            <StudyTab
              onSessionSaved={(updated) => setStudySessions(updated)}
              showToast={showToast}
            />
          )}

          {activeTab === "notes" && <NotesTab showToast={showToast} />}

          {activeTab === "settings" && (
            <SettingsTab
              lang={lang}
              setLang={setLang}
              themeMode={themeMode}
              setThemeMode={setThemeMode}
              effectiveDark={effectiveDark}
              accentColor={accentColor}
              setAccentColor={setAccentColor}
              bgTone={bgTone}
              setBgTone={setBgTone}
              fontFamily={fontFamily}
              setFontFamily={setFontFamily}
              showToast={showToast}
            />
          )}
        </div>

        {/* Mobile Bottom Navigation (Liquid Glass) */}
        <nav className="bottom-nav">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className={`bottom-nav-item ${isActive ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={19} />
                <span className="bottom-nav-label">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </main>

      {/* ── PERSISTENT MUSIC PLAYER & FULLSCREEN VISUALIZER OVERLAY ── */}
      <MusicWidget
        open={musicVisualizerOpen}
        onClose={() => setMusicVisualizerOpen(false)}
        musicActive={musicActive}
        setMusicActive={setMusicActive}
        musicPlaying={musicPlaying}
        setMusicPlaying={setMusicPlaying}
      />

      {/* Global Toast */}
      <Toast msg={toastMsg} />
    </div>
  );
}
