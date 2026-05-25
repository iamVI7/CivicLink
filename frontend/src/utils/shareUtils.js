// utils/shareUtils.js

/**
 * getIssueShareURL
 * Returns the canonical public URL for an issue page.
 * Uses window.location.origin so it works in any environment
 * (localhost, staging, production) without hardcoding.
 */
export function getIssueShareURL(issueId) {
  return `${window.location.origin}/issue/${issueId}`;
}

/**
 * copyToClipboard
 * Copies text to clipboard. Returns true on success.
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / insecure contexts
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * shareToWhatsApp
 * Opens WhatsApp with a pre-filled message containing the issue
 * title and URL. Works on mobile (opens app) and desktop (opens web).
 */
export function shareToWhatsApp(issueTitle, issueId) {
  const url  = getIssueShareURL(issueId);
  const text = `🚨 Civic Issue reported on CivicLink:\n"${issueTitle}"\n\nView & upvote here: ${url}`;
  window.open(
    `https://wa.me/?text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener,noreferrer'
  );
}

/**
 * shareNative
 * Uses the Web Share API when available (mobile browsers).
 * Falls back to copyToClipboard on desktop.
 * Returns 'native' | 'clipboard' | 'failed'.
 */
export async function shareNative(issueTitle, issueId) {
  const url = getIssueShareURL(issueId);

  if (navigator.share) {
    try {
      await navigator.share({
        title: `CivicLink — ${issueTitle}`,
        text:  `Civic issue reported in Prayagraj: "${issueTitle}". Help by upvoting!`,
        url,
      });
      return 'native';
    } catch (err) {
      // User cancelled — not a real error
      if (err.name === 'AbortError') return 'cancelled';
    }
  }

  const ok = await copyToClipboard(url);
  return ok ? 'clipboard' : 'failed';
}