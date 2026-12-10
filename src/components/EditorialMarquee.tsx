export function EditorialMarquee() {
  const items = [
    'Supply Chain Operations',
    'Inventory & Store Control',
    'ERP Transactions (GRN · MRR · MIR)',
    'FIFO Governance',
    'Stock Reconciliation',
    'Cross-Department Coordination',
  ];

  const track = [...items, ...items];

  return (
    <div
      aria-hidden="true"
      className="no-print overflow-hidden border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/80 dark:bg-[#0D0D10] py-3.5 text-zinc-600 dark:text-zinc-400"
    >
      <div className="animate-marquee flex items-center gap-8 text-xs font-mono tracking-wider">
        {track.map((label, idx) => (
          <span key={`${label}-${idx}`} className="flex items-center gap-8 whitespace-nowrap">
            <span>{label}</span>
            <span className="text-amber-600/60 dark:text-amber-400/50">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
