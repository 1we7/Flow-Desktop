import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  PlayCircle,
  LayoutGrid,
  Heart,
  Gauge,
  Wifi,
  Download,
  Database,
  Info,
  Palette,
  Music2,
  UsersRound,
  Keyboard,
  MicVocal,
  Bell,
  ShieldCheck,
  Hourglass,
  Languages,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getString } from '../../lib/i18n/index';
import { SETTINGS_CATEGORY_LABELS, SETTINGS_INDEX, type SettingEntry, type SettingsTab } from '../../lib/settings/settingsIndex';
import { highlightSettingRow, type SettingRowRouteState } from '../../lib/settings/highlightSettingRow';
import { searchSettings } from '../../lib/settings/settingsSearch';
import { useDebounce } from '../../lib/useDebounce';
import { usePageEnterMotion } from '../../lib/usePageEnterMotion';
import { SETTINGS } from '../../lib/settings/schema';
import { useAppSettingsStore } from '../../store/useAppSettingsStore';
import { useNewSettingsStore } from '../../store/useNewSettingsStore';
import { useSettingsSearchStore } from '../../store/useSettingsSearchStore';
import { SettingsSearchResults } from './SettingsSearchResults';

export type { SettingsTab };

interface CategoryDef {
  id: SettingsTab;
  icon: ReactNode;
}

const categories: CategoryDef[] = [
  { id: 'appearance', icon: <Palette size={18} /> },
  { id: 'profiles', icon: <UsersRound size={18} /> },
  { id: 'player', icon: <PlayCircle size={18} /> },
  { id: 'keyboard', icon: <Keyboard size={18} /> },
  { id: 'music', icon: <Music2 size={18} /> },
  { id: 'lyrics', icon: <MicVocal size={18} /> },
  { id: 'content', icon: <LayoutGrid size={18} /> },
  { id: 'subscriptions', icon: <Bell size={18} /> },
  { id: 'privacy', icon: <ShieldCheck size={18} /> },
  { id: 'wellbeing', icon: <Hourglass size={18} /> },
  { id: 'taste', icon: <Heart size={18} /> },
  { id: 'quality', icon: <Gauge size={18} /> },
  { id: 'network', icon: <Wifi size={18} /> },
  { id: 'language', icon: <Languages size={18} /> },
  { id: 'downloads', icon: <Download size={18} /> },
  { id: 'data', icon: <Database size={18} /> },
  { id: 'about', icon: <Info size={18} /> },
];

interface SettingsLayoutProps {
  children: (activeTab: SettingsTab) => ReactNode;
}

export function SettingsLayout({ children }: SettingsLayoutProps) {
  // Other screens can open a section directly, such as the subscribe menu opening Content.
  const requested = (useLocation().state as { settingsCategory?: SettingsTab } | null)?.settingsCategory;
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    requested && categories.some((cat) => cat.id === requested) ? requested : 'appearance',
  );
  const query = useSettingsSearchStore((state) => state.query);
  const clearQuery = useSettingsSearchStore((state) => state.clearQuery);
  const [highlight, setHighlight] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 120);
  const results = useMemo(() => searchSettings(debouncedQuery, SETTINGS_INDEX), [debouncedQuery]);
  const searching = debouncedQuery.trim().length > 0;
  const paneRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  usePageEnterMotion(paneRef, activeTab, true);

  // On phones the categories are a horizontal, scrollable strip. Keep the selected
  // one visible when a search result or a cross-screen link jumps to another tab.
  useEffect(() => {
    const active = navRef.current?.querySelector<HTMLElement>(`[data-settings-tab="${activeTab}"]`);
    active?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [activeTab]);

  const newCategories = useNewSettingsStore((state) => state.categories);
  const highlightNew = useAppSettingsStore((state) => state.values[SETTINGS.HIGHLIGHT_NEW_SETTINGS] === 'true');
  const highlightDays = Number(useAppSettingsStore((state) => state.values[SETTINGS.HIGHLIGHT_NEW_SETTINGS_DAYS]) || 7);
  useEffect(() => {
    useNewSettingsStore.getState().refresh(highlightNew, highlightDays);
  }, [highlightNew, highlightDays]);

  useEffect(() => {
    return () => {
      useSettingsSearchStore.getState().clearQuery();
    };
  }, []);

  const openResult = (entry: SettingEntry) => {
    clearQuery();
    if (entry.category === 'extensions') {
      const state: SettingRowRouteState = { settingTitle: getString(entry.title) };
      navigate('/sponsorblock', { state });
      return;
    }
    setActiveTab(entry.category);
    setHighlight(getString(entry.title));
  };

  useEffect(() => {
    if (!highlight || searching) return;
    return highlightSettingRow(paneRef.current, highlight, () => setHighlight(null));
  }, [highlight, searching]);

  return (
    <div className="mx-auto flex min-h-0 w-full flex-1 flex-col md:flex-row">
      <nav
        ref={navRef}
        aria-label={getString('settings_title')}
        className="flex w-full shrink-0 gap-2 overflow-x-auto border-b border-outline-soft px-4 py-2.5 md:w-56 md:flex-col md:overflow-y-auto md:border-e md:border-b-0 md:px-3 md:pt-6 md:pb-app-chrome md:gap-1"
      >
        <h2 className="hidden px-3 text-lg font-bold text-chrome-neutral-100 md:mb-4 md:block">{getString('settings_title')}</h2>
        {categories.map((cat) => (
          <button
            key={cat.id}
            data-settings-tab={cat.id}
            onClick={() => {
              setActiveTab(cat.id);
              clearQuery();
            }}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer md:gap-3 md:py-2.5 ${
              !searching && activeTab === cat.id
                ? 'bg-surface-container-high text-[var(--color-primary)] ring-1 ring-primary/30 md:ring-0'
                : 'text-chrome-neutral-400 hover:bg-surface-container-low hover:text-chrome-neutral-200'
            }`}
          >
            <span className="shrink-0">{cat.icon}</span>
            <span className="min-w-0 whitespace-nowrap text-start">{getString(SETTINGS_CATEGORY_LABELS[cat.id])}</span>
            {newCategories.has(cat.id) && (
              <span role="img" aria-label={getString('settings_new_badge')} className="ms-auto h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </nav>

      <div ref={paneRef} className="min-w-0 flex-1 overflow-y-auto px-4 pt-4 pb-app-chrome md:ps-10 md:pe-4 md:pt-6">
        <h2 className="mb-3 text-xl font-bold text-chrome-neutral-100 md:hidden">{getString('settings_title')}</h2>
        {searching ? <SettingsSearchResults results={results} onOpen={openResult} /> : children(activeTab)}
      </div>
    </div>
  );
}
