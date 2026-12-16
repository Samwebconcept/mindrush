import "./home.css";
import Link from "next/link";

export default function Home() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link aria-label="MINDRUSH home" className="wordmark" href="/">
          MIND<span>RUSH</span>
        </Link>
        <span className="status">
          <i aria-hidden="true" /> Platform foundation
        </span>
      </header>
      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">YOUR NEXT BRAIN BATTLE STARTS HERE</p>
        <h1 id="hero-title">
          Think fast.
          <br />
          <span>Solve smart.</span>
          <br />
          Beat everyone.
        </h1>
        <p className="intro">
          A new arena for logic, memory, and math. MINDRUSH is getting ready for
          its first challenge.
        </p>
        <div className="actions">
          <a className="primary" href="#modes">
            Explore the vision <span aria-hidden="true">↗</span>
          </a>
          <span className="launch-note">
            Built for quick thinking and fair play.
          </span>
        </div>
      </section>
      <section className="modes" id="modes" aria-label="Planned game modes">
        <article className="mode-card">
          <span className="mode-icon" aria-hidden="true">
            01
          </span>
          <div>
            <h2>Logic Rush</h2>
            <p>Spot the pattern. Find the answer.</p>
          </div>
          <span className="mode-mark" aria-hidden="true">
            ↗
          </span>
        </article>
        <article className="mode-card">
          <span className="mode-icon purple" aria-hidden="true">
            02
          </span>
          <div>
            <h2>Memory Flash</h2>
            <p>See it. Remember it. Beat the clock.</p>
          </div>
          <span className="mode-mark" aria-hidden="true">
            ↗
          </span>
        </article>
        <article className="mode-card">
          <span className="mode-icon cyan" aria-hidden="true">
            03
          </span>
          <div>
            <h2>Math Attack</h2>
            <p>Keep your cool. Crunch the numbers.</p>
          </div>
          <span className="mode-mark" aria-hidden="true">
            ↗
          </span>
        </article>
      </section>
      <footer className="footer">
        <span>© MINDRUSH</span>
        <span>Sharper play starts with a fair game.</span>
      </footer>
    </main>
  );
}
