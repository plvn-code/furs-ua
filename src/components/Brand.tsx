/**
 * The FURS_UA logo as printed on the brand's shopping bags: «FURS_UA» set in a classic roman between two pairs of
 * thin rules. Rendered as live text (Cormorant Garamond) so it takes the current colour — white over the hero video,
 * black on white. `animate` draws the rules and fades the letters in on load.
 */
export function Wordmark({ className = "", animate = false, rules = true }: { className?: string; animate?: boolean; rules?: boolean }) {
  return (
    <span className={`fu-logo${rules ? "" : " no-rules"}${animate ? " is-anim" : ""} ${className}`} role="img" aria-label="FURS_UA">
      {rules && <i className="fu-rule" aria-hidden />}
      <span className="fu-letters" aria-hidden>
        FURS<span className="fu-us">_</span>UA
      </span>
      {rules && <i className="fu-rule" aria-hidden />}
    </span>
  );
}
