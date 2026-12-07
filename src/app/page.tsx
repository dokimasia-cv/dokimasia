/**
 * @file src/app/page.tsx
 * @desc The bare domain sends visitors to the default locale.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import { BASE_PATH } from "@/const/site";
import { routing } from "@/i18n/routing";
import { url } from "@/lib/seo/meta";

/** Where the bare domain goes. */
const TARGET = `${BASE_PATH}/${routing.defaultLocale}/`;

/**
 * A static host cannot answer with a 3xx, and Next's redirect() only works once its scripts run,
 * so this is a plain refresh that also works without JavaScript.
 */
const RootPage = () => (
  <html lang={routing.defaultLocale}>
    <head>
      <meta httpEquiv="refresh" content={`0;url=${TARGET}`} />
      <link rel="canonical" href={url("")} />
      <meta name="robots" content="noindex" />
    </head>
    <body>
      {/* i18n-ignore: the site name */}
      <a href={TARGET}>Dokimasia</a>
    </body>
  </html>
);

export default RootPage;
