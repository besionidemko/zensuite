/** A row of key numbers, each with its name and an optional remark. */
type Stat = { label: string; value: string; note?: string | undefined };

export function StatList({ stats }: { stats: readonly Stat[] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {stats.map(({ label, value, note }) => (
        <div key={label} className="flex flex-col">
          <dt className="text-sm text-ink-muted">{label}</dt>
          <dd>
            <span className="block text-xl font-semibold">{value}</span>
            {note && <span className="text-sm text-ink-muted">{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
