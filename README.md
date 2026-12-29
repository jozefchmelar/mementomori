# mementomori

## https://www.jozefchemelar.com/mementomori


Simple web app to visualize Memento Mori

Run the UI regression tests with `npm ci` followed by `npm test`. The current
test dependencies require Node.js 22.22.2+, 24.15+, or 26+.

The About dialog contains an explanation of the life-in-weeks calendar and
printing in the page HTML. `about.html` provides a standalone fallback.

Open `index.html` directly in a browser to customize and print an A4, A3, or
A2 poster. Under Advanced, age marker size is specified in millimetres for A4
and scales proportionally for larger paper. Fonts are loaded from Google Fonts
when available; local fallback fonts are used offline.

All poster, grid, week, typography, layout, framing, and view controls are
validated and stored in the URL. Missing or invalid values use the displayed
control defaults; out-of-range numbers are clamped and snapped to each
control's valid step. Text, including empty text and punctuation, is URL-encoded
by `URLSearchParams`. Unknown query parameters and URL fragments are
preserved. Opening a shared URL or navigating with Back/Forward restores the
complete editor state.

For a clean start page containing only the poster preview, add
`?age=35&life=90&view=poster`. Arbitrary poster options can be combined with
`view=poster`; settings such as zoom and preview framing remain in the URL even
though their controls and the site chrome are hidden. Remove `view=poster`, set
`view=editor`, or press Escape to return to the editor. The view is URL-backed
and also follows Back/Forward navigation.

URLs include the age and custom text; they may also be stored in browser
history and web server or proxy access logs.

For a more focused framed view, use **Present full screen** at the top left of
the preview, or add `view=presentation`. Presentation view uses a separate
landscape, viewport-sized layout on desktop: the lifetime is split into two
chronological week panels so every week remains visible without stretching
the poster or its cells. It switches to a stacked layout on portrait/mobile
screens, retains custom fills and age markers, and always uses a substantial
frame over the light-gray preview background. It responds to viewport changes
without modifying editor zoom, frame, poster-only, or print settings. The
panel and quote bounds are measured at each layout, and short viewports scroll
vertically rather than clipping or overlapping content. The close button or Escape returns through the browser history when presentation
was entered from the editor; direct presentation URLs return to the editor in
place. Zoom, frame, and presentation view state remain independently
URL-backed.

Use the preview zoom controls to enlarge or reduce the poster on screen, or
select Fit to return to the fitted view. Zoom, frame state, and every other
setting update the current URL with `history.replaceState`, so ordinary edits
do not create navigation entries. Zoom does not affect printing.
The preview aligns boxes to screen pixels for consistent rendering; at very
small zoom levels it falls back to the same vector grid used for printing.
The Preview frame switch at the top right shows or hides a black frame on
screen only. Page margin sets the space around the poster content; its A4
value scales proportionally for larger paper and applies to printing too.
On narrow screens the preview appears above the scrollable controls.

When changing `styles.css`, `app.js`, or `analytics.js`, update the corresponding version query
in `index.html` so browsers load the new asset rather than a cached copy.
Update the displayed version in `index.html` on each deployment using
`vYYYY.MM.DD.N`, incrementing N for deployments on the same day.

Google Analytics (`G-K1N3TDREFE`) and Google Tag Manager (`GTM-M6BJD962`) load
only after local consent is accepted. Google code runs in a hidden `srcdoc`
iframe with exactly `sandbox="allow-scripts"`, without `allow-same-origin` or
navigation permission, and with `referrerpolicy="no-referrer"`. The frame's
bootstrap aborts if the parent is unexpectedly same-origin or if a referrer is
present. It exposes only the top-level origin and pathname to analytics;
queries and fragments are never copied into the frame, network referrer, or
analytics configuration. A sanitized base URL also prevents relative-URL
resolution from exposing the editor URL.

The parent does not pass URL-derived messages to the frame and has no message
handler. Consequently, GTM code has an opaque origin and cannot access the
parent URL, DOM, storage, or cookies. Cookie and local-storage persistence
inside the isolated frame is browser-dependent and may be unavailable because
of that opaque origin and third-party storage policies. Analytics requests may
therefore be present without the persistent client/session identifiers
available to a normally embedded tag. This privacy limitation is intentional.
`file://` pages never load analytics because a safe external analytics origin
cannot be represented without sending a local filesystem path.

Visitors can manage consent through Privacy settings. Accepting loads analytics
immediately; rejecting removes the frame and reloads an active page. Consent
storage changes in another tab reload the page. Previously created Google
cookies may remain until they expire or are cleared in the browser. Google
Fonts still receive normal, no-referrer resource requests when available.
