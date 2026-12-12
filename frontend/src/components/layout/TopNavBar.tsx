import { BookOpen, Compass, Film, FlaskConical, Mountain, ScrollText, Stamp, Volume2, VolumeX } from 'lucide-react';
import type { AppMode, UiTheme } from '../../types/xiake';

interface TopNavBarProps {
  mode: AppMode;
  onChangeMode: (m: AppMode) => void;
  uiTheme: UiTheme;
  onToggleTheme: () => void;
  reliefEnabled: boolean;
  onToggleRelief: () => void;
  interludeEnabled: boolean;
  onToggleInterlude: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  stampedCount: number;
  onOpenPoster: () => void;
  onOpenCitations: () => void;
  onReplayPrologue: () => void;
}

export function TopNavBar({
  mode,
  onChangeMode,
  uiTheme,
  onToggleTheme,
  reliefEnabled,
  onToggleRelief,
  interludeEnabled,
  onToggleInterlude,
  audioEnabled,
  onToggleAudio,
  stampedCount,
  onOpenPoster,
  onOpenCitations,
  onReplayPrologue,
}: TopNavBarProps) {
  const navItems: Array<{ id: AppMode; label: string; icon: typeof BookOpen }> = [
    { id: 'story', label: '行纪故事', icon: BookOpen },
    { id: 'explore', label: '舆图考索', icon: Compass },
    { id: 'labs', label: '格物考据斋', icon: FlaskConical },
  ];

  return (
    <header className="fixed top-3 left-3 right-3 md:left-5 md:right-5 z-40 pointer-events-none">
      <div className="paper-panel pointer-events-auto px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* 左侧古籍刊头印记 */}
        <button
          type="button"
          onClick={onReplayPrologue}
          title="重温展卷序幕"
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <span className="cinnabar-seal-filled px-1.5 py-0.5 text-xs font-bold group-hover:scale-105 transition-transform">
            明刻
          </span>
          <div>
            <div className="font-serif-cn text-sm sm:text-base font-bold text-[var(--text-primary)] leading-none">
              徐霞客游记
            </div>
            <div className="text-[10px] text-[var(--text-secondary)] hidden sm:block mt-0.5 font-serif-cn">
              1613–1640 · 历史地理古舆图
            </div>
          </div>
        </button>

        {/* 中央三态模式切换 */}
        <nav
          aria-label="主功能模式切换"
          className="flex items-center gap-1 bg-[var(--bg-subtle)] p-1 rounded-[5px] border border-[var(--border-subtle)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeMode(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`tactile-press inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-[4px] text-xs cursor-pointer min-h-[34px] ${
                  active
                    ? 'bg-[var(--accent-cinnabar)] text-[#FAF5E8] font-semibold shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-solid)] font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 右侧工具栏：底图切换 / 山川晕渲 / Q版过场 / 典籍史料库 / 行迹签 / 声景 */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={uiTheme === 'antique-silk' ? '切换为明刻墨本舆图' : '切换为馆藏绢本舆图'}
            title={uiTheme === 'antique-silk' ? '当前：馆藏绢本（点击换明刻墨本）' : '当前：明刻墨本（点击换馆藏绢本）'}
            className="tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)] text-xs font-medium cursor-pointer min-h-[34px]"
          >
            <ScrollText className="w-3.5 h-3.5 text-[var(--geo-karst)]" />
            <span className="hidden xl:inline">
              {uiTheme === 'antique-silk' ? '馆藏绢本' : '明刻墨本'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleRelief}
            aria-pressed={reliefEnabled}
            title={reliefEnabled ? '关闭三维山川晕渲（回归丝滑平面）' : '开启三维山川晕渲视角'}
            className={`tactile-press hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border text-xs font-medium cursor-pointer min-h-[34px] ${
              reliefEnabled
                ? 'bg-[var(--geo-mountain)] text-[#FAF5E8] border-[var(--geo-mountain)] font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">山川晕渲</span>
          </button>

          <button
            type="button"
            onClick={onToggleInterlude}
            aria-pressed={interludeEnabled}
            title={interludeEnabled ? '已开启Q版旅途过场动画（点击关闭直跳）' : '已关闭过场动画（点击开启旅途绘本）'}
            className={`tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border text-xs font-medium cursor-pointer min-h-[34px] ${
              interludeEnabled
                ? 'bg-[var(--geo-water-bg)] text-[var(--geo-water)] border-[var(--geo-water)]/50 font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">旅途过场</span>
          </button>

          <button
            type="button"
            onClick={onOpenCitations}
            aria-label="打开典籍史料库与学术口径"
            title="典籍史料库 · 名家评注 · 生平年谱"
            className="tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--geo-mountain)] text-xs font-medium cursor-pointer min-h-[34px]"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--geo-mountain)]" />
            <span className="hidden md:inline">典籍史料</span>
          </button>

          <button
            type="button"
            onClick={onOpenPoster}
            className="tactile-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-[var(--accent-cinnabar)]/60 bg-[var(--accent-cinnabar-bg)] text-[var(--accent-cinnabar)] hover:bg-[var(--accent-cinnabar)] hover:text-[#FAF5E8] text-xs font-semibold cursor-pointer min-h-[34px]"
          >
            <Stamp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">行迹签</span>
            <span className="font-mono-num text-[11px] px-1 rounded-[2px] bg-[var(--bg-panel-solid)] text-[var(--accent-cinnabar)]">
              {stampedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? '关闭环境声景' : '开启环境声景'}
            title={audioEnabled ? '声景伴游已开启' : '开启山风溪水声景'}
            className={`tactile-press inline-flex items-center gap-1 px-2 py-1.5 rounded-[4px] border text-xs font-medium cursor-pointer min-h-[34px] ${
              audioEnabled
                ? 'bg-[var(--geo-mountain)] text-[#FAF5E8] border-[var(--geo-mountain)] font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
