/**
 * TRU Finance portal – Google Apps Script host.
 * The page talks directly to the TRU database (Supabase), so Apps Script only
 * serves the page once per visit. This removes the "too many users" limit.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('TRU Finance')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .setFaviconUrl('https://raw.githubusercontent.com/sherysalah133-droid/Video3d/claude/pensive-gauss-6n1xr4/tru-portal/icons/icon-192.png')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
