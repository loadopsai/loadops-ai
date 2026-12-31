export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faqs">
      {items.map(({ q, a }) => <div key={q} className="faq"><h3>{q}</h3><p>{a}</p></div>)}
    </div>
  );
}
