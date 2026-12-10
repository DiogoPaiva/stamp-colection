type PageSizeSelectProps = { value: number; onChange: (value: number) => void; options?: number[] };

export default function PageSizeSelect({ value, onChange, options = [25, 50, 100, 250] }: PageSizeSelectProps) {
  return <label className="page-size-control">Por página<select value={value} onChange={(event) => onChange(Number(event.target.value))}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}
