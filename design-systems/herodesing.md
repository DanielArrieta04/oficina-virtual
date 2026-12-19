# Hero Design


Build a single standalone index.html file (all CSS inline in a <style> tag, no frameworks, no build step, no JS libraries) that recreates the "Incredible" AI landing-page hero section described below, exactly. Do not download any assets; use the remote URLs as given.


ASSETS (use these exact URLs)
- Background video (1920x1080, 8s, seamless loop): https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261008_133213_ac6ca18c-2a30-4b4a-9f35-6d29fd35d5e1.mp4
- Poster / fallback image: https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261008_133121_2d07c3c5-63fb-420e-996e-e0e86f62ed09.png


FONTS
Load from Google Fonts with preconnect: "Instrument Serif" (400) and "Inter" (300, 400, 500, 600, 700).
- --serif: "Instrument Serif", "Times New Roman", serif
- --sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif


CSS VARIABLES
--bg #fffcf1; --ink #0d0d0d; --muted #9b9a94; --muted-2 #b9b7ae; --btn #222222


GLOBAL
- * { box-sizing: border-box; margin: 0; padding: 0 }
- body: font-family var(--sans), color var(--ink), background var(--bg), -webkit-font-smoothing antialiased, text-rendering optimizeLegibility.
- Links: inherit color, no underline. Buttons: no border, no background, inherit font, cursor pointer.
- Page title: "Incredible — The reasoning model built for what matter."


PAGE WRAPPER (<main class="page">)
- max-width 1054px, margin 0 auto, overflow hidden, position relative.
- background: radial-gradient(60% 420px at 50% 250px, #ffffff 0%, rgba(255,255,255,0.85) 35%, rgba(255,252,241,0) 100%), #fffcf1 — a soft white glow behind the headline on a warm cream page.


1) NAV (<header>)
- flex, align-items center, space-between, padding 22px 63px 0, height 65px.
- Left group (flex, gap 30px):
  - Logo text "Incredible": 16px, weight 600, letter-spacing -0.035em, color #3a3a3a.
  - Links "About", "Pricing", "Blog": flex gap 22px, 12px, letter-spacing -0.01em, color #8c8b86, hover color #0d0d0d (transition color .2s).
- Right group (flex, gap 22px):
  - "Log In": 15px, letter-spacing -0.03em, color #2b2b2b.
  - "Join Now" button: inline-flex centered, height 43px, padding 0 16px, 15px, letter-spacing -0.03em, color #2b2b2b, background #fff, border 1px solid #d9d8d3, border-radius 12px, box-shadow 0 1px 2px rgba(0,0,0,0.03). Hover: border-color #bdbcb6, box-shadow 0 2px 6px rgba(0,0,0,0.06).


2) HERO COPY (centered column, text-align center, padding 60px 24px 0)
a) Announcement pill: inline-flex, gap 6px, height 22px, padding 0 8px 0 7px, font 9.5px, letter-spacing -0.01em, color #6f6e69, background #fff, border-radius 999px, box-shadow 0 0 0 1px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.06), white-space nowrap.
   - Leading dot: 7x7px circle, background radial-gradient(circle at 40% 40%, #f0a37c, #d9764a), box-shadow 0 0 0 2px rgba(233,140,98,0.22).
   - Text: "Announcing our Series A: " then "$23M in total funding" (weight 500, color #1d1d1d), then link "Read more" (weight 500, #1d1d1d, underlined, text-underline-offset 1.5px, margin-left 2px).
b) H1, margin-top 12px, font-family var(--serif), weight 400, font-size 64px, line-height 61px, letter-spacing -0.012em, color #0b0b0b:
   - Line 1: "The reasoning model"
   - Line 2 in a display:block <span>: "built for what matter." — font-size 53px, letter-spacing 0, padding-bottom 6px, gradient text: linear-gradient(180deg, #2f2f2f 0%, #6d6d6b 55%, #8a8a87 100%) with background-clip text and transparent fill.
c) Paragraph, margin-top 10px, max-width 372px, 13.5px, weight 400, line-height 17.5px, letter-spacing -0.04em, color #9b9a94:
   "Incredible is an AI model that works through problems carefully before producing an answer. Connect via API, build in minutes, and ship intelligence you can actually trust."
d) CTA button "Join the  waitlist" (note a double space between "the" and "waitlist", use &nbsp; + space) followed by a 10x10 arrow-up-right icon (SVG viewBox 0 0 10 10, stroke #fff, stroke-width 1.2, round caps/joins, path "M1.5 8.5l7-7M3.5 1.5h5v5"):
   - inline-flex, gap 14px, height 44px, margin-top 15px, padding 0 16px 0 12px, 15px, letter-spacing -0.03em, color #fff, background linear-gradient(180deg, #303030 0%, #1c1c1c 100%), border-radius 12px.
   - box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 0 0 1px #171717, 0 6px 14px rgba(0,0,0,0.22), 0 2px 4px rgba(0,0,0,0.18).
   - Hover: translateY(-1px) and shadows 0 10px 20px rgba(0,0,0,0.24), 0 3px 6px rgba(0,0,0,0.18) (keep the inset and 1px ring). transition transform .2s, box-shadow .2s.
e) Social proof row, margin-top 19px, flex, gap 8px, 12.5px, letter-spacing -0.03em, color #9b9a94:
   - Three overlapping 20x20 circular avatars (border 1.5px solid #fffcf1, margin-left -6px except the first, overflow hidden). Each is an inline SVG (viewBox 0 0 20 20) cartoon head: a colored background rect, a skin-tone face circle (cx 10, cy 8.5, r 3.6), a dark hair shape on top and a colored shoulders shape at the bottom (path "M3.5 20c.4-4 3-6 6.5-6s6.1 2 6.5 6z").
     1. bg #f6c84c, face #f7d9c4, hair #3a2a25, shirt #e2574c
     2. bg #f29bb4, face #f3cdb5, hair #5a2d4a, shirt #7a5bd6
     3. bg #5b8def, face #f5d2b8, hair #2b2b3a, shirt #f4b740
   - Text: "10k+ users already joined"


3) VIDEO STAGE (<section class="stage">)
- position relative, margin 28px 26px 0 25px, height 411px, border-radius 12px, overflow hidden, isolation isolate.
- Fallback background: #c9a777 with the poster image, center / cover, no-repeat.
- <video autoplay muted loop playsinline preload="auto" poster="[poster URL]" aria-hidden="true"> with a <source type="video/mp4"> pointing to the video URL. Style: position absolute, inset 0, width/height 100%, object-fit cover, object-position center 60%, z-index -1. The video must loop continuously.
- Prompt wrapper: position absolute, left 50%, top 106px, width 470px, max-width calc(100% - 32px), transform translateX(-50%).
  a) Glass prompt box (<form>): flex column, space-between, height 145px, padding 17px 17px 17px 18px, border-radius 12px, background linear-gradient(180deg, rgba(244,240,236,0.86) 0%, rgba(236,234,233,0.93) 100%), border 1px solid rgba(255,255,255,0.75), box-shadow 0 0 0 3px rgba(255,255,255,0.28), 0 10px 30px rgba(60,35,10,0.18), backdrop-filter blur(14px) saturate(1.2) (include -webkit- prefix).
     - <textarea placeholder="Ask anything...">: fills remaining space, no resize/border/outline, transparent, Inter 13.5px, letter-spacing -0.02em, color #2b2b2b, placeholder color #4d4b48 at full opacity.
     - Bottom row (flex, align center, gap 7px):
       - "Attach" button with an 11px paperclip icon before the label (SVG viewBox 0 0 12 12, stroke #2d2d2d, width 1.2, round; path "M8.3 5.2v3a2.3 2.3 0 01-4.6 0V3.3a1.5 1.5 0 013 0v4.6a.7.7 0 01-1.4 0V4").
       - "Select style" button with an 11px chevron-down after the label (path "M3 4.5l3 3 3-3").
       - Both: inline-flex, gap 6px, height 30px, padding 0 8px, 13px, letter-spacing -0.04em, color #2d2d2d, background rgba(240,239,238,0.7), border 1px solid rgba(0,0,0,0.09), border-radius 7px; hover background rgba(255,255,255,0.85).
       - Send button pushed right (margin-left auto): 28x28px, background #0a0a0a, border-radius 7px, centered 12px white arrow-up icon (viewBox 0 0 12 12, stroke #fff, width 1.3, path "M6 10V2M2.5 5.5L6 2l3.5 3.5"); hover translateY(-1px).
  b) Suggestion chips below the box: flex, centered, wrap, gap 14px, margin-top 24px. Three buttons: "Analyze my contract", "Summarize this log", "Review my code". Each: height 32px, padding 0 9px, 13px, letter-spacing -0.035em, color #2e2c29, background rgba(228,223,216,0.86), border 1px solid rgba(255,255,255,0.35), border-radius 10px, box-shadow 0 2px 8px rgba(40,25,5,0.14), backdrop-filter blur(10px), nowrap; hover background rgba(244,241,236,0.95).


4) TRUSTED BY (padding 61px 24px 54px, centered)
- Caption "Trusted by teams building serious products": 12.5px, letter-spacing -0.03em, color #b9b7ae.
- Logo row: flex, align center, space-between, max-width 756px, margin 26px auto 0, color #a3a29d. All logos are monochrome grey wordmarks using currentColor, built from text plus simple inline SVG marks:
  1. "brightree" — 21px, weight 400, letter-spacing -0.03em, padding-top 10px, with a small 20x11 cluster of four rectangles positioned absolutely above the "b" (left 9px, top 0): rects (0,0,9x6), (10.5,2,6x4), (5,7,5x4), (11.5,7,7x4).
  2. "practice fusion" (thin space between words) — 21px, weight 300, letter-spacing -0.03em, preceded by a 28x20 double zig-zag ribbon/crown icon (path "M1 1l6 4 7-4 7 4 6-4v8l-6 4-7-4-7 4-6-4z" plus a second "M1 12l6 4 7-4 7 4 6-4v3l-6 4-7-4-7 4-6-4z" at opacity .65).
  3. "Bonafide" — 22px, weight 700, letter-spacing -0.05em.
  4. "twilio" — 20px, weight 700, letter-spacing -0.06em, preceded by a 21x21 icon: a ring (circle r 8.8, stroke-width 3, no fill) with four dots (r 1.9) at (7.8,7.8), (13.2,7.8), (7.8,13.2), (13.2,13.2).
  5. "Parachute Health" on two lines — 6.5px, weight 600, line-height 1.15, left-aligned, preceded by a 36x18 arch icon (path "M0 18C0 8 8 0 18 0s18 8 18 18h-8c0-5.5-4.5-10-10-10S8 12.5 8 18z" plus inner dome "M11 18c0-3.9 3.1-7 7-7s7 3.1 7 7z" at opacity .55).


ANIMATION
- The only motion is the looping background video plus the hover transitions listed above (all .2s). No scroll or entrance animations.
- @media (prefers-reduced-motion: reduce) { * { transition: none !important } }


RESPONSIVE
- max-width 900px: nav padding 22px 32px 0; logo row wraps, centered, gap 26px 44px.
- max-width 640px:
  - Nav: padding 16px 16px 0, height 56px, hide the About/Pricing/Blog links, right gap 16px, "Log In" 14px, "Join Now" height 38px, padding 0 13px, 14px, radius 10px.
  - Hero copy padding 44px 16px 0; pill max-width 100%.
  - H1: font-size clamp(40px, 12.6vw, 56px), line-height 0.96, margin-top 14px; second line 0.83em, padding-bottom 4px.
  - Paragraph: margin-top 12px, 14px, line-height 19px, max-width 340px. CTA margin-top 18px.
  - Stage: margin 28px 16px 0, height 440px; prompt wrapper top 72px; chips gap 8px, margin-top 18px (they wrap to two rows).
  - Trusted: padding 44px 16px; logos gap 24px 32px.
- max-width 380px: pill font 8.5px, gap 4px, padding 0 6px; stage height 470px.
- There must be no horizontal scroll at any width.


Output only the complete index.html.