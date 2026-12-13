export function Mark({ className = "" }: { className?: string }) {
  // Four stacked stones, a nod to "stacking commitments". Shared by the landing page and the admin.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <ellipse cx="16" cy="26" rx="11" ry="4" fill="currentColor" />
      <ellipse cx="16" cy="19" rx="8.5" ry="3.4" fill="currentColor" opacity=".8" />
      <ellipse cx="16" cy="13" rx="6" ry="2.8" fill="currentColor" opacity=".6" />
      <ellipse cx="16" cy="8" rx="3.5" ry="2.2" fill="currentColor" opacity=".45" />
    </svg>
  );
}
