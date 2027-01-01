import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from '../webgl/heroCanvas';
import { initSpecsCanvas } from '../webgl/specsCanvas';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../lib/crypto';
import type { FinishId } from '../types/store';

gsap.registerPlugin(ScrollTrigger);

export function LandingPage() {
  const { state, addToBag, navigate } = useStore();
  const cms = state.landingCms;

  // Bind configurator to primary flagship product
  const flagship = state.products.find((p) => p.slug === 'material-flask') ?? state.products[0];
  const finishOptions = flagship?.finishes ?? [
    { id: 'sage', name: 'Alpine Sage', hex: '#48634B' },
    { id: 'basalt', name: 'Basalt Black', hex: '#222624' },
    { id: 'glacier', name: 'Glacier Silver', hex: '#B4BDB8' },
  ];
  const sizeOptions = flagship?.sizes ?? [
    { label: '750 ml', price: 42, cost: 16, scale: 0.94 },
    { label: '950 ml', price: 48, cost: 19, scale: 1.0 },
    { label: '1.2 L', price: 54, cost: 22, scale: 1.06 },
  ];

  const [finish, setFinish] = useState<FinishId>(finishOptions[0]?.id ?? 'sage');
  const [sizeIdx, setSizeIdx] = useState<number>(Math.min(1, Math.max(0, sizeOptions.length - 1)));
  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);

  const slides = cms.showcaseSlides.length > 0 ? cms.showcaseSlides : [];
  const activeSlide = slides[Math.min(activeStage, Math.max(0, slides.length - 1))];
  const selectedSize = sizeOptions[Math.min(sizeIdx, sizeOptions.length - 1)] ?? sizeOptions[0];
  const activeFinishObj = finishOptions.find((f) => f.id === finish) ?? finishOptions[0];

  useLayoutEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 14;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter((el): el is HTMLElement => el !== null);
      if (showcaseRef.current && frames.length > 1) {
        const totalDuration = Math.max(1, frames.length - 1) * 1.05 + 0.35;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * totalDuration;
              let nextIdx = 0;
              for (let i = 1; i < frames.length; i += 1) {
                if (t >= 0.25 + (i - 1) * 1.05 + 0.72) nextIdx = i;
              }
              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            0.25 + (i - 1) * 1.05
          );
        });
        tl.set({}, {}, totalDuration);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, [slides.length]);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) window.clearTimeout(stageTimerRef.current);
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 110);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath = i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    setSplitAnimate(animate);
    setSplitPct(Math.max(0, Math.min(100, pct)));
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleOrderAdd = () => {
    if (!flagship) return;
    addToBag({
      productId: flagship.id,
      slug: flagship.slug,
      name: cms.orderTitle || flagship.name,
      image: cms.orderImage || flagship.image,
      finishId: activeFinishObj?.id ?? 'sage',
      finishName: activeFinishObj?.name ?? 'Alpine Sage',
      sizeLabel: selectedSize?.label ?? '950 ml',
      price: selectedSize?.price ?? flagship.price,
      cost: selectedSize?.cost ?? flagship.cost,
      qty: 1,
    });
  };

  const tileClasses = ['bento-tall', 'bento-top', 'bento-bottom'];

  return (
    <>
      {/* SECTION 1: Asymmetric Split Hero */}
      <section id="hero" className="hero">
        <canvas
          ref={heroCanvasRef}
          id="hero-gl-canvas"
          className="hero-canvas"
          aria-hidden="true"
        />

        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="hero-title">{cms.heroTitle}</h1>
            <p className="hero-sub">{cms.heroSub}</p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary magnetic-btn"
                onClick={() => navigate('shop')}
              >
                {cms.heroPrimaryCta}
              </button>
              <a href="#showcase" className="btn btn-ghost">
                {cms.heroSecondaryCta}
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 256 256"
                  fill="none"
                  aria-hidden="true"
                >
                  <line
                    x1="64"
                    y1="64"
                    x2="192"
                    y2="192"
                    stroke="currentColor"
                    strokeWidth="20"
                    strokeLinecap="round"
                  />
                  <polyline
                    points="88 192 192 192 192 88"
                    stroke="currentColor"
                    strokeWidth="20"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>

          <div className="hero-stage" ref={heroStageRef} id="hero-stage">
            <div className="flask-tilt-wrap" ref={tiltWrapRef} id="flask-tilt-wrap">
              {cms.heroImage ? (
                <img
                  src={cms.heroImage}
                  alt={cms.heroTitle}
                  className="flask-hero-img"
                  id="hero-flask-img"
                  data-finish={finish}
                  width={519}
                  height={940}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="img-fallback img-fallback-tall">
                  <span>{cms.orderTitle}</span>
                </div>
              )}
            </div>
            <div className="flask-shadow" ref={shadowRef} aria-hidden="true" />

            <div className="hero-swatches" role="radiogroup" aria-label="Select flask finish">
              {finishOptions.map((opt) => {
                const isActive = finish === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    className={`swatch-btn${isActive ? ' is-active' : ''}`}
                    data-finish={opt.id}
                    aria-checked={isActive}
                    aria-label={`${opt.name} finish`}
                    onClick={() => setFinish(opt.id)}
                  >
                    <span className="swatch-dot" style={{ background: opt.hex }} />
                    <span className="swatch-label">{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Pinned Environmental Showcase */}
      {slides.length > 0 && (
        <section
          id="showcase"
          ref={showcaseRef}
          className="showcase-pin"
          style={{
            height: slides.length > 1 ? `${Math.max(200, (slides.length - 1) * 90 + 100)}dvh` : '100dvh',
          }}
        >
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {slides.map((stage, i) => (
                <figure
                  key={stage.id}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  {stage.src ? (
                    <img
                      src={stage.src}
                      alt={stage.alt || stage.title}
                      className="showcase-img"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="img-fallback showcase-img">
                      <span>{stage.title}</span>
                    </div>
                  )}
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              {activeSlide && (
                <div
                  className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                  id="showcase-caption"
                >
                  <h2 className="caption-title" id="caption-title">
                    {activeSlide.title}
                  </h2>
                  <p className="caption-sub" id="caption-sub">
                    {activeSlide.sub}
                  </p>
                </div>
              )}

              <div className="showcase-dots" role="tablist" aria-label="Showcase angles">
                {slides.map((stage, i) => (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={`Angle ${i + 1}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: Interactive Thermal Comparison Slider */}
      <section id="thermal" className="thermal-section">
        <div className="container thermal-grid">
          <div
            className="comparison-wrap"
            ref={compWrapRef}
            id="comparison-wrap"
            onPointerDown={handleCompPointerDown}
            onPointerMove={handleCompPointerMove}
            onPointerUp={handleCompPointerUp}
            onPointerCancel={handleCompPointerUp}
          >
            <div className="comparison-layer comparison-hot">
              <img
                src={cms.thermalHotImage}
                alt="Hot thermal retention view"
                className="comparison-img"
                referrerPolicy="no-referrer"
              />
            </div>

            <div
              className="comparison-layer comparison-cold"
              id="comparison-cold"
              style={{
                clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                transition: splitAnimate ? 'clip-path 380ms var(--ease-out)' : 'none',
              }}
            >
              <img
                src={cms.thermalColdImage}
                alt="Cold thermal retention view"
                className="comparison-img"
                referrerPolicy="no-referrer"
              />
            </div>

            <div
              className={`comparison-handle${splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''}`}
              id="comparison-handle"
              role="slider"
              tabIndex={0}
              aria-label="Compare cold and hot insulation"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(splitPct)}
              style={{
                left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                transition: splitAnimate ? 'left 380ms var(--ease-out)' : 'none',
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
              }}
            >
              <div className="handle-line" />
              <div className="handle-knob">
                <svg width="19" height="19" viewBox="0 0 256 256" fill="none" aria-hidden="true">
                  <polyline points="176 144 208 176 176 208" stroke="currentColor" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="48" y1="176" x2="208" y2="176" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
                  <polyline points="80 112 48 80 80 48" stroke="currentColor" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="208" y1="80" x2="48" y2="80" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          <div className="thermal-copy">
            <h2 className="section-title">{cms.thermalTitle}</h2>
            <p className="section-sub">{cms.thermalSub}</p>

            <div className="segmented-control" role="tablist" aria-label="Thermal performance">
              <button
                type="button"
                role="tab"
                className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                aria-selected={splitPct >= 98}
                onClick={() => updateSplit(100, true)}
              >
                {cms.thermalColdLabel}
              </button>
              <button
                type="button"
                role="tab"
                className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                aria-selected={splitPct <= 2}
                onClick={() => updateSplit(0, true)}
              >
                {cms.thermalHotLabel}
              </button>
            </div>

            <div className="thermal-metrics">
              <div className="metric-item">
                <span className="metric-value">{cms.thermalColdValue}</span>
                <span className="metric-label">{cms.thermalColdCaption}</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{cms.thermalHotValue}</span>
                <span className="metric-label">{cms.thermalHotCaption}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Asymmetric 3-Tile Editorial Bento */}
      <section id="craft" className="bento-section">
        <div className="container">
          <div className="section-header-stack">
            <h2 className="section-title">{cms.craftTitle}</h2>
          </div>

          <div className="bento-grid" ref={bentoGridRef}>
            {cms.bentoTiles.map((tile, idx) => (
              <article
                key={tile.id}
                className={`bento-tile ${tileClasses[idx % 3]} reveal-tile`}
              >
                {tile.isSpecsCanvas ? (
                  <canvas
                    ref={specsCanvasRef}
                    id="specs-gl-canvas"
                    className="specs-canvas"
                    aria-hidden="true"
                  />
                ) : tile.image ? (
                  <img
                    src={tile.image}
                    alt={tile.title}
                    className="bento-img"
                    referrerPolicy="no-referrer"
                  />
                ) : null}

                <div
                  className={`bento-footer${tile.isSpecsCanvas ? ' bento-footer-specs' : ''}`}
                >
                  <div>
                    <h3 className="bento-title">{tile.title}</h3>
                    <p className="bento-sub">{tile.sub}</p>
                  </div>
                  {tile.badge && <span className="spec-badge">{tile.badge}</span>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: Interactive Finish & Size Configurator + Order */}
      <section id="order" className="order-section">
        <div className="container order-grid">
          <div className="order-preview" id="order-preview">
            <div className="order-plinth" aria-hidden="true" />
            <img
              src={cms.orderImage}
              alt={cms.orderTitle}
              className="order-flask-img"
              id="order-flask-img"
              data-finish={finish}
              width={519}
              height={940}
              style={{ transform: `scale(${selectedSize?.scale ?? 1})` }}
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="order-panel">
            <h2 className="section-title">{cms.orderTitle}</h2>
            <p className="order-price" id="order-price">
              {formatCurrency(selectedSize?.price ?? 48)}
            </p>

            <div className="config-group">
              <span className="config-label">Finish</span>
              <div className="option-row" id="order-finish-row">
                {finishOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pill-option${finish === opt.id ? ' is-active' : ''}`}
                    onClick={() => setFinish(opt.id)}
                  >
                    <span className="dot" style={{ background: opt.hex }} />
                    {opt.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="config-group">
              <span className="config-label">Capacity</span>
              <div className="option-row" id="order-size-row">
                {sizeOptions.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    className={`pill-option${sizeIdx === idx ? ' is-active' : ''}`}
                    onClick={() => setSizeIdx(idx)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="spec-list">
              {cms.orderSpecs.map((spec, idx) => (
                <div key={`${spec.key}-${idx}`} className="spec-row">
                  <span className="spec-key">{spec.key}</span>
                  <span className="spec-val">{spec.value}</span>
                </div>
              ))}
            </div>

            <div className="order-cta-stack">
              <button
                type="button"
                className="btn btn-primary btn-full magnetic-btn"
                id="add-to-bag-btn"
                onClick={handleOrderAdd}
              >
                <span className="btn-label" id="add-to-bag-label">
                  {cms.orderCtaLabel} - {formatCurrency(selectedSize?.price ?? 48)}
                </span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={() => navigate('product', { slug: flagship?.slug ?? 'material-flask' })}
              >
                View Reviews & Size Guide
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
