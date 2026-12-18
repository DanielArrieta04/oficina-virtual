"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

const motionQuery = "(prefers-reduced-motion: no-preference)";
const cursorQuery = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function SplitTextReveal({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  return <h1 className="venue-split-title" aria-label={text}>
    {words.map((word, index) => <Fragment key={index}>
      {index > 0 && " "}
      <span aria-hidden="true" className="venue-title-word"
        style={{ "--word-step": Math.min(index, 9) } as CSSProperties}>{word}</span>
    </Fragment>)}
  </h1>;
}


export function MagneticButton({ href, children }: { href: string; children: ReactNode }) {
  const anchor = useRef<HTMLAnchorElement>(null);

  function move(event: PointerEvent<HTMLSpanElement>) {
    if (event.pointerType !== "mouse" || !matchMedia(cursorQuery).matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    anchor.current?.style.setProperty("--pull-x", Math.max(-6, Math.min(6, x * 6)).toFixed(2) + "px");
    anchor.current?.style.setProperty("--pull-y", Math.max(-6, Math.min(6, y * 6)).toFixed(2) + "px");
  }

  function reset() {
    anchor.current?.style.removeProperty("--pull-x");
    anchor.current?.style.removeProperty("--pull-y");
  }

  return <span className="venue-magnet-hitbox" onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
    <a ref={anchor} className="venue-button venue-magnetic" href={href}>{children}</a>
  </span>;
}

export function OdometerMetric({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const visual = useRef<HTMLElement>(null);
  const final = new Intl.NumberFormat("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  useEffect(() => {
    const target = visual.current;
    if (!target || !("IntersectionObserver" in window) || !matchMedia(motionQuery).matches) return;
    const media = matchMedia(motionQuery);
    const format = new Intl.NumberFormat("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      target.textContent = final;
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!media.matches) return;
      const start = performance.now();
      const tick = (now: number) => {
        const fraction = Math.min(1, (now - start) / 350);
        const eased = 1 - (1 - fraction) ** 3;
        if (fraction >= 1) { finish(); return; }
        const text = format.format(value * eased);
        if (target.textContent !== text) target.textContent = text;
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .45 });
    if (value > 0) observer.observe(target);
    media.addEventListener("change", finish);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", finish);
      finish();
    };
  }, [value, decimals, final]);
  return <span className="venue-metric"><span className="sr-only">{final}</span><bdi dir="ltr" ref={visual} aria-hidden="true">{final}</bdi></span>;
}

export function HoverImageReveal({ children, photos }: { children: ReactNode; photos: string[] }) {
  const floating = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const active = useRef(-1);
  const frame = useRef(0);
  const position = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  function animate() {
    const point = position.current;
    point.x += (point.targetX - point.x) * .19;
    point.y += (point.targetY - point.y) * .19;
    floating.current?.style.setProperty("transform", "translate3d(" + point.x + "px," + point.y + "px,0)");
    if (Math.abs(point.targetX - point.x) + Math.abs(point.targetY - point.y) > .5) frame.current = requestAnimationFrame(animate);
    else frame.current = 0;
  }

  function hide() {
    active.current = -1;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    floating.current?.removeAttribute("data-visible");
  }

  useEffect(() => {
    return () => cancelAnimationFrame(frame.current);
  }, []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !matchMedia(cursorQuery).matches
      || !(event.target instanceof Element)) return;
    const service = event.target.closest<HTMLElement>("[data-service-photo]");
    const index = Number(service?.dataset.servicePhoto ?? -1);
    const photo = photos[index];
    const preview = floating.current;
    if (!photo || !preview || !image.current) { hide(); return; }
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const right = event.clientX + 20 + width <= innerWidth - 12;
    const x = Math.max(12, right ? event.clientX + 20 : event.clientX - width - 18);
    const y = Math.max(12, Math.min(innerHeight - height - 12, event.clientY - height * .32));
    if (active.current < 0) position.current = { x, y, targetX: x, targetY: y };
    else Object.assign(position.current, { targetX: x, targetY: y });
    if (index !== active.current) {
      active.current = index;
      image.current.src = photo;
      preview.setAttribute("data-visible", "");
    }
    if (!frame.current) frame.current = requestAnimationFrame(animate);
  }

  return <div className="venue-service-list" onPointerMove={move} onPointerLeave={hide} onPointerCancel={hide}>
    {children}
    <div ref={floating} className="venue-hover-preview" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={image} alt="" width={272} height={186} decoding="async" />
    </div>
  </div>;
}

export function StickyGlassNavbar({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <header className="venue-nav venue-glass-nav" data-scrolled={scrolled ? "true" : undefined}>{children}</header>;
}
