import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import './AppPage.css';

interface Diagram {
  id: string;
  name: string;
  updatedAt: string;
  thumbnail?: string;
}

const MOCK_DIAGRAMS: Diagram[] = [
  { id: '1', name: 'System Architecture', updatedAt: '2 hours ago' },
  { id: '2', name: 'User Flow — Onboarding', updatedAt: 'Yesterday' },
  { id: '3', name: 'Database Schema v3', updatedAt: '3 days ago' },
  { id: '4', name: 'API Design Draft', updatedAt: 'Last week' },
];

export function AppPage() {
  const { user, logout } = useAuth();
  const [diagrams] = useState<Diagram[]>(MOCK_DIAGRAMS);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeDiagram, setActiveDiagram] = useState<Diagram | null>(null);
  const [prompt, setPrompt] = useState('');
  const [aiWorking, setAiWorking] = useState(false);

  const handleNewDiagram = () => {
    const newDiagram: Diagram = {
      id: Date.now().toString(),
      name: 'Untitled Diagram',
      updatedAt: 'Just now',
    };
    setActiveDiagram(newDiagram);
  };

  const handleAiGenerate = async () => {
    if (!prompt.trim()) return;
    setAiWorking(true);
    // Placeholder for AI generation
    await new Promise((r) => setTimeout(r, 2000));
    setAiWorking(false);
    setPrompt('');
  };

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <svg className="brand-icon-sm" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="url(#grad2)" />
              <path d="M10 20 Q20 8 30 20 Q20 32 10 20Z" fill="white" fillOpacity="0.9" />
              <circle cx="20" cy="20" r="4" fill="white" />
              <defs>
                <linearGradient id="grad2" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#6366f1" />
                  <stop offset="1" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            {sidebarOpen && <span className="sidebar-brand-name">AI Draw.io</span>}
          </div>
          <button className="collapse-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? '←' : '→'}
          </button>
        </div>

        <div className="sidebar-content">
          <button className="btn-new-diagram" onClick={handleNewDiagram}>
            <span className="icon">+</span>
            {sidebarOpen && <span>New Diagram</span>}
          </button>

          {sidebarOpen && (
            <>
              <p className="sidebar-section-label">Recent</p>
              <nav className="diagram-list">
                {diagrams.map((d) => (
                  <button
                    key={d.id}
                    className={`diagram-item ${activeDiagram?.id === d.id ? 'active' : ''}`}
                    onClick={() => setActiveDiagram(d)}
                  >
                    <span className="diagram-icon">
                      <DiagramIcon />
                    </span>
                    <span className="diagram-info">
                      <span className="diagram-name">{d.name}</span>
                      <span className="diagram-meta">{d.updatedAt}</span>
                    </span>
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} />
              ) : (
                <span>{user?.name?.charAt(0).toUpperCase()}</span>
              )}
            </div>
            {sidebarOpen && (
              <div className="user-details">
                <span className="user-name">{user?.name}</span>
                <span className="user-email">{user?.email}</span>
              </div>
            )}
          </div>
          <button className="btn-logout" onClick={logout} title="Sign out">
            <LogoutIcon />
          </button>
        </div>
      </aside>

      {/* ── Main canvas area ── */}
      <main className="canvas-area">
        {activeDiagram ? (
          <>
            <header className="canvas-header">
              <h2 className="diagram-title">{activeDiagram.name}</h2>
              <div className="canvas-actions">
                <button className="btn-secondary">Share</button>
                <button className="btn-secondary">Export</button>
                <button className="btn-primary-sm">Save</button>
              </div>
            </header>

            <div className="canvas-workspace">
              <div className="canvas-placeholder">
                <DiagramPlaceholderIcon />
                <p>Your diagram canvas</p>
                <p className="canvas-hint">Use the AI panel below to generate or modify diagrams</p>
              </div>
            </div>

            {/* ── AI Prompt bar ── */}
            <div className="ai-prompt-bar">
              <div className="ai-badge">AI</div>
              <input
                className="ai-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe what to draw… e.g. 'Add a caching layer between the API and database'"
                onKeyDown={(e) => e.key === 'Enter' && handleAiGenerate()}
                disabled={aiWorking}
              />
              <button
                className="ai-generate-btn"
                onClick={handleAiGenerate}
                disabled={aiWorking || !prompt.trim()}
              >
                {aiWorking ? <Spinner /> : 'Generate'}
              </button>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <EmptyStateIcon />
            <h2>Start with a diagram</h2>
            <p>Create a new diagram or pick one from the sidebar</p>
            <button className="btn-primary-lg" onClick={handleNewDiagram}>
              + New Diagram
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/* ── Inline SVG icons ── */
function DiagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="9" y="1" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="5" y="11" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <line x1="4" y1="5" x2="4" y2="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="12" y1="5" x2="12" y2="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="4" y1="8" x2="12" y2="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="8" y1="8" x2="8" y2="11" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function DiagramPlaceholderIcon() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
      <rect x="5" y="5" width="26" height="18" rx="4" stroke="#6366f1" strokeWidth="2" strokeDasharray="4 2" />
      <rect x="49" y="5" width="26" height="18" rx="4" stroke="#6366f1" strokeWidth="2" strokeDasharray="4 2" />
      <rect x="27" y="57" width="26" height="18" rx="4" stroke="#6366f1" strokeWidth="2" strokeDasharray="4 2" />
      <line x1="18" y1="23" x2="18" y2="40" stroke="#6366f1" strokeWidth="2" />
      <line x1="62" y1="23" x2="62" y2="40" stroke="#6366f1" strokeWidth="2" />
      <line x1="18" y1="40" x2="62" y2="40" stroke="#6366f1" strokeWidth="2" />
      <line x1="40" y1="40" x2="40" y2="57" stroke="#6366f1" strokeWidth="2" />
    </svg>
  );
}

function EmptyStateIcon() {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
      <circle cx="48" cy="48" r="44" stroke="rgba(99,102,241,0.2)" strokeWidth="2" />
      <path d="M30 48 Q48 20 66 48 Q48 76 30 48Z" stroke="#6366f1" strokeWidth="2" fill="rgba(99,102,241,0.1)" />
      <circle cx="48" cy="48" r="8" stroke="#8b5cf6" strokeWidth="2" fill="rgba(139,92,246,0.15)" />
      <line x1="48" y1="12" x2="48" y2="22" stroke="rgba(99,102,241,0.3)" strokeWidth="2" />
      <line x1="48" y1="74" x2="48" y2="84" stroke="rgba(99,102,241,0.3)" strokeWidth="2" />
      <line x1="12" y1="48" x2="22" y2="48" stroke="rgba(99,102,241,0.3)" strokeWidth="2" />
      <line x1="74" y1="48" x2="84" y2="48" stroke="rgba(99,102,241,0.3)" strokeWidth="2" />
    </svg>
  );
}

function Spinner() {
  return <span className="spinner-sm" />;
}
