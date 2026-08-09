export type PageTab<T extends string> = {
  id: T;
  label: string;
  count?: number;
};

type Props<T extends string> = {
  tabs: PageTab<T>[];
  value: T;
  onChange: (id: T) => void;
  'aria-label'?: string;
};

export function PageTabs<T extends string>({
  tabs,
  value,
  onChange,
  'aria-label': ariaLabel = 'Sections',
}: Props<T>) {
  return (
    <div className="page-tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          className={`page-tab${value === tab.id ? ' active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span className="page-tab-count">{tab.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
