const demoStyle = `
:root { color-scheme: light; --paper:#f8f5ee; --ink:#211e1a; --muted:#625c53; --accent:#a4432c; --line:#d9d0c3; }
* { box-sizing:border-box }
html { scroll-behavior:smooth }
body { margin:0; background:var(--paper); color:var(--ink); font:16px/1.55 system-ui,sans-serif }
a { color:inherit }
img { display:block; width:100%; object-fit:cover; background:#d8c4b0 }
h1,h2,h3,p,figure { margin:0 }
h1,h2,h3 { font-family:Georgia,serif; font-weight:400; line-height:1.02; letter-spacing:-.045em }
.wrap { width:min(1312px, calc(100% - 96px)); margin-inline:auto }
header .wrap { display:flex; align-items:center; justify-content:space-between; gap:24px; min-height:86px; border-bottom:1px solid var(--line) }
.brand { display:inline-flex; gap:12px; align-items:center; text-decoration:none; font-size:19px; font-weight:750; letter-spacing:-.05em; line-height:1 }
.mark { display:grid; place-items:center; width:42px; height:42px; color:white; background:var(--accent); font:22px Georgia,serif }
.brand small { display:block; margin-top:5px; font:10px system-ui,sans-serif; letter-spacing:.14em; text-transform:uppercase }
nav { display:flex; flex-wrap:wrap; gap:26px; font-size:14px }
nav a { text-underline-offset:5px }
nav a:first-child { text-decoration:none }
.hero { display:grid; grid-template-columns:1fr 1.08fr; gap:clamp(28px,5vw,80px); align-items:center; padding-block:38px 62px }
.eyebrow { color:var(--accent); text-transform:uppercase; font-size:12px; font-weight:700; letter-spacing:.15em }
h1 { font-size:clamp(46px,6.35vw,104px); margin:17px 0 28px }
h1 em { color:var(--accent); font-weight:400 }
.actions { display:flex; gap:12px 20px; align-items:center; flex-wrap:wrap }
.button { display:inline-flex; align-items:center; justify-content:center; gap:14px; padding:12px 18px; min-height:46px; background:var(--accent); color:white; text-decoration:none; font-size:14px; font-weight:650 }
.button:hover { background:#803321 }
.text-link { font-size:14px; font-weight:650; text-underline-offset:5px }
.hero img { height:clamp(340px,43vw,600px); object-position:50% 55% }
figcaption { color:var(--muted); font-size:12px; padding-top:7px }
.catalog { border-top:1px solid var(--line); padding-block:38px 76px }
.catalog-head { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:end; gap:20px; margin-bottom:24px }
h2 { font-size:clamp(39px,5vw,70px) }
.note { margin-top:10px; color:var(--muted); font-size:14px }
.filters { display:flex; gap:6px; flex-wrap:wrap }
.filters button { font:inherit; font-size:14px; cursor:pointer; border:1px solid var(--line); background:transparent; color:var(--ink); padding:9px 13px; min-height:44px }
.filters button[aria-pressed=true] { background:var(--ink); color:white; border-color:var(--ink) }
.grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:22px }
.card { border-bottom:1px solid var(--line); padding-bottom:15px }
.card img { aspect-ratio:4/3 }
.card p { margin-top:12px }
h3 { font-size:clamp(25px,3vw,40px); margin-top:5px }
.contact { background:#27221e; color:var(--paper); padding-block:52px 24px }
.contact-main { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:24px }
.contact address { font-style:normal; margin-top:12px }
.footer-note { display:flex; justify-content:space-between; flex-wrap:wrap; gap:9px; border-top:1px solid #62584e; margin-top:38px; padding-top:17px; color:#dfd4c8; font-size:12px }
:focus-visible { outline:2px solid currentColor; outline-offset:4px }
.skip { position:absolute; left:16px; top:12px; transform:translateY(-150%); z-index:1 }
.skip:focus { transform:none }
.sr { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%) }
@media(max-width:850px) { .wrap { width:calc(100% - 48px) } .hero { grid-template-columns:1fr } .hero img { height:min(60vw,440px); min-height:250px } }
@media(max-width:620px) { .wrap { width:calc(100% - 32px) } header .wrap { flex-wrap:wrap; padding-block:15px; gap:13px } nav { gap:16px } .hero { padding-block:27px 40px } .grid { grid-template-columns:1fr } .catalog { padding-block:30px 42px } }
@media(prefers-reduced-motion:reduce) { html { scroll-behavior:auto } }
`;
