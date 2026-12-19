# Neko Health


Build the top of a landing page for a preventive-health body-scan clinic, recreating the look and feel of nekohealth.com. Include only three sections: a **full-bleed video hero that shrinks into a rounded card**, an **"Introducing the Scan" accordion** with body-scan imagery, and a **"New York, we're open"** location section. Use semantic HTML, modern CSS and vanilla JS. Make it responsive (mobile → 1440px) and respect `prefers-reduced-motion`. Use a placeholder brand name, your own footage and a fictional address.

## Visual language

- **Feel:** clinical luxury, like a high-end spa crossed with a medical lab. Soft daylight, calm pale blues and an elegant book serif. Very airy, with almost no decoration.
- **Colours** (approximate hex for the site's oklch values):
  - background `#FFFFFF`
  - ink `#22292C` (deep blue-slate)
  - muted ink `#55707A`
  - pale clinic blue `#E3F2F7` (section background)
  - lightest blue `#F1F7F9`
  - neutral tint `#F2F5F5`
  - brand blue `#3F9DD3` (primary CTA)
  - deep navy `#0C2633`
- **Fonts:**
  - Headlines: "Orleans" (fallback "Canela", "Ogg" or "Cormorant Garamond Medium") at weight 400. H1 100px/1.0; H2 68px/80px.
  - UI and body: "IBM Plex Sans" — body 18px/24px with tracking -0.1px; small caps labels 16px/500 with tracking 0.6px, uppercase.
- **Radii:** buttons and cards 29px (soft pills), media frames up to 46–64px, logo tile 10px.
- **Shadows:** none. Depth comes from photography and pale blue fields.

## Section 1 — Hero

- **Announcement bar:** a 56px strip at the very top, centered 15px ink text: "**[Brand] NYC.** Now open. <u>Join the waitlist</u>".
- **Header** (transparent over the video, 104px tall on desktop):
  - Left: a 48px **black rounded-square logo tile** with a white abstract monogram.
  - Centre: a frosted glass pill nav (`rgba(255,255,255,.75)` with blur) holding "Health scan", "Technology", "About us" and "Careers" in 15px ink.
  - Right: a brand-blue pill "Join the waitlist →" (white 18px/500 text, 60px tall, padding 8px 16px 8px 24px, 29px radius).
- **Background:** a full-viewport, autoplaying, muted, looping video of the clinic: a person in a white robe stepping into a softly lit, circular white scanning booth lined with small round sensor ports, while a clinician in a sage uniform guides them. Warm, cream daylight.
- **Headline:** "The future of / preventive health" in Orleans 100px, ink colour, centered over the video.
- **Button:** a dark ink pill "Join the waitlist →" centered near the bottom (55px tall, white text).
- **Scroll effect:** as you scroll, the full-bleed video **shrinks into an inset card** with 16px side margins and large rounded bottom corners (about 106px), revealing the white page around it. The header logo and CTA stay fixed.

## Section 2 — "Introducing the [Brand] Scan"

- **Background:** a soft vertical gradient from white at the top into pale clinic blue `#E3F2F7`.
- **Heading:** centered H2 "Introducing the / [Brand] Health Scan" (Orleans 68px/80px).
- **Body:** centered, max 620px, 18px: "Capture millions of data points about your health, then a clinician helps you understand your results – all in one 60 minute visit. HSA/FSA eligible."
- **Accordion:** a stack of 5 white rows (600px wide, 29px radius, 8px gap). Each row has:
  - a small rounded thumbnail on the left showing a **pale blue translucent "x-ray" body render** (skin, arm, heart, full-body circulation, body silhouette)
  - an uppercase label (16px/500, tracking 0.6px) and a one-line description (15px, muted)
  - a "+" icon on the right
  - rows:
    - **SKIN** — Every visible mole, captured in seconds
    - **BLOOD** — Blood draw with same-visit results
    - **HEART** — Cardiovascular health, fully mapped
    - **CIRCULATION** — Detecting early signs of dysfunction
    - **BODY** — Your body composition, precisely measured
- **Accordion behaviour:** clicking a row expands it to show a larger render and 2–3 lines of detail; the "+" rotates into "×". Only one row is open at a time.
- **Link:** a small text link "Learn more" below the stack.

## Section 3 — "New York, we're open"

- **Background:** continues on pale clinic blue `#E3F2F7`.
- **Visual:** at the top, a soft, glowing **dotted globe** (a sphere made of small pale-blue dots) rising from behind the content and partly cropped, gently rotating.
- **Copy** (centered):
  - H2 "New York, we're open".
  - "Find us at [address] in SoHo." in 16px ink.
  - A brand-blue pill "Join the waitlist →".
- **Hand-off:** the section ends with the top edge of a large white rounded card (29px radius) that begins the next section.

## Do / Don't

- **Do:** use an elegant serif for headlines and IBM Plex Sans for everything else, pale clinical blues, soft daylight photography and video, pill-shaped buttons, x-ray-style body renders, and lots of whitespace.
- **Don't:** use bold colours, gradients on buttons, shadows, stock medical clichés (stethoscopes, ECG lines), or dense text.