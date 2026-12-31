export default function Points({ items }: { items: { icon: React.ReactNode; title: string; text: string }[] }) {
  return (
    <div className="points">
      {items.map((p) => (
        <div key={p.title} className="point">
          <div className="tile" aria-hidden="true">{p.icon}</div>
          <div><h3>{p.title}</h3><p>{p.text}</p></div>
        </div>
      ))}
    </div>
  );
}
