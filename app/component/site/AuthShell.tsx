/** The card used to log in, sign up and reset a password, with room for a panel beside it. */
export default function AuthShell({ title, note, side, children }: { title: string; note?: string; side?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="lo"><div className="auth">
      <div className={`auth-in${side ? "" : " one"}`}>
        {side && <div className="auth-side">{side}</div>}
        <div className="auth-card">
          <div className="auth-head">
            <div className="mark" aria-hidden="true">AI</div>
            <h1>{title}</h1>
            {note && <p>{note}</p>}
          </div>
          {children}
        </div>
      </div>
    </div></div>
  );
}
