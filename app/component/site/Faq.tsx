export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="lo-faq">
      {items.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
