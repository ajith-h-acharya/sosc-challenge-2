import { Icon } from './Icons.jsx';

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Open source, sized for real life
          </p>
          <h1 id="hero-title">
            Find a contribution that fits <span className="highlight">the time you have.</span>
          </h1>
          <p className="hero-lede">
            Answer seven quick questions about your skills, confidence, human languages,
            programming languages, and free time. Get three realistic open-source starting points
            — each with a built-in first-hour plan, a plain-language glossary, a GitHub search
            filtered to the programming languages you choose, and a skill-building ladder from your
            first docs fix to a small code change.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-large" href="#quiz">
              Find my path
              <Icon name="arrow-right" />
            </a>
            <a className="btn btn-ghost btn-large" href="#how">
              See how matching works
            </a>
          </div>
          <ul className="trust-list">
            <li>
              <Icon name="lock" />
              No account needed
            </li>
            <li>
              <Icon name="shield-check" />
              Rules choose matches, not AI
            </li>
            <li>
              <Icon name="sparkles" />
              AI plan is optional
            </li>
          </ul>
        </div>

        <div className="hero-preview" aria-hidden="true">
          <span className="preview-note preview-note-one">
            <Icon name="check" />
            First-hour plan included
          </span>
          <div className="preview-card">
            <div className="preview-top">
              <span className="preview-kicker">Your match #1</span>
              <span className="preview-match">30-minute path</span>
            </div>
            <div className="preview-tags">
              <span className="chip chip-category">
                <Icon name="pen" />
                Documentation
              </span>
              <span className="chip chip-time">
                <Icon name="clock" />
                About 30 minutes
              </span>
            </div>
            <h2>Patch a broken documentation link</h2>
            <p>Find one dead link in a project&rsquo;s docs, confirm the right destination, and offer a small, specific fix.</p>
            <ol className="preview-steps">
              <li>
                <span>1</span>Pick a docs page you use and confirm the link is broken
              </li>
              <li>
                <span>2</span>Find the right destination and check the contributing guide
              </li>
              <li>
                <span>3</span>Open one tiny PR or issue with the old and new link
              </li>
            </ol>
            <span className="preview-footer">
              Built-in plan · 4 steps · 60 min
            </span>
          </div>
          <span className="preview-note preview-note-two">
            <Icon name="sparkles" />
            AI personalisation is optional
          </span>
        </div>
      </div>
    </section>
  );
}
