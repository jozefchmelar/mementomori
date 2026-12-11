# mementomori
Simple web app to visualize Memento Mori

The About dialog contains an explanation of the life-in-weeks calendar and
printing in the page HTML. `about.html` provides a standalone fallback.

Open `index.html` directly in a browser to customize and print an A4, A3, or
A2 poster. Under Advanced, age marker size is specified in millimetres for A4
and scales proportionally for larger paper. Fonts are loaded from Google Fonts
when available; local fallback fonts are used offline.

Use the preview zoom controls to enlarge or reduce the poster on screen, or
select Fit to return to the fitted view. Zoom does not affect printing.
The Preview frame switch at the top right shows or hides a black frame on
screen only. Page margin sets the space around the poster content; its A4
value scales proportionally for larger paper and applies to printing too.

When changing `styles.css`, `app.js`, or `analytics.js`, update the corresponding version query
in `index.html` so browsers load the new asset rather than a cached copy.
Update the displayed version in `index.html` on each deployment using
`vYYYY.MM.DD.N`, incrementing N for deployments on the same day.

Google Analytics and Google Tag Manager load only if a visitor accepts
analytics cookies. Configure the Tag Manager container for analytics only and
avoid adding a second GA4 tag for the same property. Visitors can change their
choice through Privacy settings. The choice is stored locally; previously set
Google Analytics cookies may remain until they expire or are cleared in the
browser.
