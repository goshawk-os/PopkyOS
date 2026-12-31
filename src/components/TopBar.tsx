import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type ActiveView = 'overview' | 'desktop' | 'tweaks' | 'installer' | 'github';

interface TopBarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onExportClick: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'desktop', label: 'Live Desktop' },
  { id: 'tweaks', label: 'Tweaks' },
  { id: 'installer', label: 'Installer' },
  { id: 'github', label: 'GitHub Build' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeView, onNavigate, onExportClick }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: ActiveView) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 bg-[#090A0C]/90 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-[1360px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-white/90 transition-colors"
        >
          PopkyOS
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#FF5A1F]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExportClick}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export Build
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-zinc-300 hover:text-white rounded-md border border-white/[0.1] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[#0E1014] border-b border-white/[0.08] px-5 py-4 space-y-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`block w-full text-left py-2.5 text-sm font-medium border-b border-white/[0.05] last:border-b-0 ${
                activeView === item.id ? 'text-[#FF5A1F]' : 'text-zinc-300'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onExportClick();
            }}
            className="w-full mt-2 py-2.5 text-sm font-semibold text-white bg-[#FF5A1F] rounded-md"
          >
            Export Build
          </button>
        </div>
      )}
    </header>
  );
};
