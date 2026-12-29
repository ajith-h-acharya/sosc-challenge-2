import { Icon } from './Icons.jsx';

export function Header() {
  return (
    <header className="site-header" id="top">
      <div className="wrap header-inner">
        <a className="brand" href="#top" aria-label="Two-Hour Contributor — back to top">
          <span className="brand-mark">
            <Icon name="clock" />
          </span>
          <span className="brand-text">
            Two-Hour <em>Contributor</em>
          </span>
        </a>
        <nav className="site-nav" aria-label="Main">
          <a className="nav-primary" href="#quiz">
            Find a path
          </a>
          <a href="#ladder">Ladder</a>
          <a href="#how">How it works</a>
        </nav>
      </div>
    </header>
  );
}
