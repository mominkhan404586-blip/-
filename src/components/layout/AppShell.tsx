import {
  Bell,
  BookOpen,
  Home,
  Settings,
  Sparkles,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { APP_NAME_EN } from '../../data/coachingData';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import type { AppLanguage, CenterSettings, NavTab, ThemeMode } from '../../types';
import { formatMonthLabel, getLocalMonthKey } from '../../utils/dateSystem';
import { getCopy } from '../../utils/i18n';
import { InstitutionLogo } from '../common/InstitutionLogo';
import { ThemeModeToggle } from '../common/ThemeModeToggle';

interface AppShellProps {
  settings: CenterSettings;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  notificationCount: number;
  updateAvailable?: boolean;
  updateLatestVersion?: string;
  updateBannerDismissed?: boolean;
  onDismissUpdateBanner?: () => void;
  onOpenUpdate?: () => void;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onOpenNotifications: () => void;
  children: ReactNode;
}

export function AppShell({
  settings,
  activeTab,
  onTabChange,
  notificationCount,
  updateAvailable = false,
  updateLatestVersion,
  updateBannerDismissed = false,
  onDismissUpdateBanner,
  onOpenUpdate,
  onChangeThemeMode,
  onOpenNotifications,
  children,
}: AppShellProps) {
  const isOnline = useOnlineStatus();
  const lang: AppLanguage = settings.language || 'bn';
  const copy = getCopy(lang);
  const logoSrc = settings.logoDataUrl;
  const legacyNames = ['হিসাবি', 'হিসাবী', 'Hishabi', 'Hisabi'];
  const displayName =
    !settings.centerName || legacyNames.includes(settings.centerName)
      ? APP_NAME_EN
      : settings.centerName;

  const monthKey = settings.activeMonthKey || getLocalMonthKey();
  const displayMonth = formatMonthLabel(monthKey, lang);

  const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: copy.navHome, icon: Home },
    { id: 'students', label: copy.navStudents, icon: Users },
    { id: 'batches', label: copy.navBatches, icon: BookOpen },
    { id: 'accounts', label: copy.navAccounts, icon: Wallet },
    { id: 'more', label: copy.navMore, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#11221B] flex flex-col lg:flex-row">
      {/* Desktop Emerald Clean Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#DCE6E1] z-30 no-print">
        <div className="px-5 pt-6 pb-5 border-b border-[#EAF2EE]">
          <div className="flex items-center gap-3">
            <InstitutionLogo
              src={logoSrc}
              alt={displayName}
              shape={settings.logoShape || 'rounded'}
              transform={settings.logoTransform}
              size="md"
            />
            <div className="min-w-0">
              <h1 className="text-base font-bold text-[#11221B] truncate">
                {displayName === 'BatchFee' ? (
                  <>Batch<span className="text-[#F97316]">Fee</span></>
                ) : (
                  displayName
                )}
              </h1>
              <p className="text-[11px] text-[#687E76] truncate">
                {displayName === 'BatchFee' ? copy.appSubtitle : displayMonth}
              </p>
            </div>
          </div>
        </div>

        <nav aria-label={copy.desktopMenu} className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 min-h-[46px] rounded-xl text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E3F2EC] text-[#0B533E] font-bold'
                    : 'text-[#445C53] hover:bg-[#F4F7F5] font-medium'
                }`}
              >
                <span className="relative shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.id === 'more' && updateAvailable && (
                    <span
                      aria-label="Update available"
                      className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#F97316] ring-2 ring-white"
                    />
                  )}
                </span>
                <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
                {item.id === 'more' && updateAvailable && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[#F97316] text-white text-[10px] font-bold">
                    {lang === 'en' ? 'NEW' : 'আপডেট'}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EAF2EE] text-xs text-[#687E76]">
          <p className="font-semibold text-[#445C53] truncate">
            {settings.directorName || `${APP_NAME_EN} — Smart Fee Management`}
          </p>
          <p className="mt-0.5 truncate">
            {settings.address || copy.offlineAccounting}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Mobile / Desktop Top App Bar */}
        <header className="sticky top-0 z-20 h-14 bg-[#F4F7F5]/95 backdrop-blur-md border-b border-[#DCE6E1] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <InstitutionLogo
              src={logoSrc}
              alt={displayName}
              shape={settings.logoShape || 'rounded'}
              transform={settings.logoTransform}
              size="sm"
              className="lg:hidden"
            />
            <div className="min-w-0">
              <p className="text-[11px] text-[#687E76] leading-tight lg:hidden">
                {displayMonth}
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#11221B] truncate leading-tight">
                <span className="lg:hidden">
                  {displayName === 'BatchFee' ? (
                    <>Batch<span className="text-[#F97316]">Fee</span></>
                  ) : (
                    displayName
                  )}
                </span>
                <span className="hidden lg:inline">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label} ·{' '}
                  {displayName === 'BatchFee' ? (
                    <>Batch<span className="text-[#F97316]">Fee</span></>
                  ) : (
                    displayName
                  )}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] text-xs font-semibold whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                {copy.offline}
              </span>
            )}
            {onChangeThemeMode && (
              <ThemeModeToggle
                variant="icon"
                value={settings.themeMode || 'light'}
                language={lang}
                onChange={onChangeThemeMode}
              />
            )}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={copy.notificationsAria(notificationCount)}
              className="relative w-10 h-10 rounded-full bg-white border border-[#DCE6E1] flex items-center justify-center text-[#11221B] hover:bg-[#EAF2EE] transition-colors cursor-pointer"
            >
              <Bell className="w-4.5 h-4.5" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center font-mono tabular-nums shadow-sm">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable View Body */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 lg:pb-8">
          {updateAvailable && !updateBannerDismissed && activeTab !== 'more' && (
            <div
              role="status"
              data-no-i18n="true"
              className="mb-4 rounded-2xl border border-[#F97316]/50 bg-[#FFF2E6] px-3.5 py-2.5 flex items-center justify-between gap-2.5 no-print"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#F97316] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#11221B] truncate">
                    {lang === 'en'
                      ? `Update available${updateLatestVersion ? `: v${updateLatestVersion}` : ''}`
                      : `নতুন আপডেট পাওয়া গেছে${updateLatestVersion ? `: v${updateLatestVersion}` : ''}`}
                  </p>
                  <p className="text-[11px] text-[#445C53] truncate">
                    {lang === 'en'
                      ? 'Update in-place without uninstalling — data stays safe.'
                      : 'অ্যাপ না মুছেই আপডেট করুন — সব ডেটা অক্ষত থাকবে।'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => (onOpenUpdate ? onOpenUpdate() : onTabChange('more'))}
                  className="min-h-[34px] px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  {lang === 'en' ? 'Update' : 'আপডেট'}
                </button>
                {onDismissUpdateBanner && (
                  <button
                    type="button"
                    onClick={onDismissUpdateBanner}
                    aria-label={lang === 'en' ? 'Dismiss update banner' : 'আপডেট বার্তা বন্ধ করুন'}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A3412] hover:bg-white/60 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Exact Design 01 — Material 3 Tonal Indicator Bottom Navigation Bar */}
      <nav
        aria-label={copy.mainNav}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#DCE6E1] grid grid-cols-5 items-center px-1 pt-1.5 pb-safe no-print"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center min-h-[54px] gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F6B50] rounded-xl"
            >
              <span
                className={`relative flex items-center justify-center w-14 h-7 rounded-full transition-colors duration-150 ${
                  active ? 'bg-[#E3F2EC] text-[#0B533E]' : 'text-[#687E76]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                {item.id === 'more' && updateAvailable && (
                  <span
                    aria-label="Update available"
                    className="absolute top-0.5 right-3 w-2.5 h-2.5 rounded-full bg-[#F97316] ring-2 ring-white"
                  />
                )}
              </span>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  active ? 'text-[#0B533E] font-bold' : 'text-[#687E76] font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
