export type Tab = 'train' | 'history' | 'exercises' | 'progress' | 'settings'

const TABS: { name: Tab; label: string; icon: string }[] = [
  { name: 'train', label: 'Train', icon: 'M6 7v10 M3 9.5v5 M18 7v10 M21 9.5v5 M6 12h12' },
  { name: 'history', label: 'History', icon: 'M12 7v5l3 2 M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18' },
  { name: 'exercises', label: 'Exercises', icon: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14 M16 16l4.5 4.5' },
  { name: 'progress', label: 'Progress', icon: 'M4 19h16 M5 15l4.5-5l3.5 3l6-7' },
  { name: 'settings', label: 'Settings', icon: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 5v4 M9 15v4' },
]

export function TabBar({ tab, onSelect }: { tab: Tab; onSelect: (tab: Tab) => void }) {
  return (
    <nav className="border-t-2 border-edge bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg px-1">
        {TABS.map(({ name, label, icon }) => (
          <button
            key={name}
            type="button"
            onClick={() => onSelect(name)}
            aria-current={tab === name ? 'page' : undefined}
            className="group flex min-h-15 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted transition hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-accent"
          >
            <span className="rounded-lg border-2 border-transparent px-2.5 py-0.5 transition group-aria-[current=page]:border-edge group-aria-[current=page]:bg-accent group-aria-[current=page]:text-on-accent group-aria-[current=page]:shadow-brutal-sm">
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={icon} />
              </svg>
            </span>
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}
