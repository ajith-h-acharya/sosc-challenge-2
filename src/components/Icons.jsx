/*
 * Inline SVG icons. The symbol sprite lives in index.html so every icon
 * shares one definition and nothing is fetched from an icon CDN.
 */
export function Icon({ name, className = '' }) {
  return (
    <svg className={className ? 'icon ' + className : 'icon'} aria-hidden="true" focusable="false">
      <use href={'#icon-' + name} />
    </svg>
  );
}
