import { Icon } from './Icons.jsx';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <a className="brand brand-footer" href="#top" aria-label="Two-Hour Contributor — back to top">
          <span className="brand-mark">
            <Icon name="clock" />
          </span>
          <span className="brand-text">
            Two-Hour <em>Contributor</em>
          </span>
        </a>
        <p>Built for the SOSC Recruitment Challenge · MIT licensed · No accounts, no tracking, no AI required.</p>
      </div>
    </footer>
  );
}
