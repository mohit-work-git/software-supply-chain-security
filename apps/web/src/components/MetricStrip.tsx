type MetricTone = "findings" | "deps" | "members" | "alerts";

type MetricItem = {
  label: string;
  value: string;
  tone: MetricTone;
};

type MetricStripProps = {
  items: MetricItem[];
};

export function MetricStrip({ items }: MetricStripProps) {
  return (
    <div className="metric-strip">
      {items.map((item) => (
        <div key={item.label} className={`metric-card metric-${item.tone}`}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
