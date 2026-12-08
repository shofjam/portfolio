"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { projects, type Project } from "../../data/portfolio";

const filters = ["All", "Product engineering", "Microservices", "Web application", "Operations", "Frontend", "Legacy modernization"];

type GalleryState = { project: Project; index: number };

type DragState = { pointerId: number; startX: number; startY: number; horizontal: boolean };

const SWIPE_THRESHOLD = 50;
const DRAG_HINT_THRESHOLD = 10;
const MAX_DRAG_OFFSET = 160;

const Work = () => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [gallery, setGallery] = useState<GalleryState | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressCloseUntilRef = useRef(0);

  const visibleProjects = useMemo(() => activeFilter === "All" ? projects : projects.filter((project) => project.category === activeFilter), [activeFilter]);
  const isGalleryOpen = gallery !== null;
  const activeGallery = gallery && gallery.project.images.length > 0
    ? { project: gallery.project, images: gallery.project.images, index: gallery.index }
    : null;

  const openGallery = useCallback((project: Project, index: number) => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setGallery({ project, index });
  }, []);

  const closeGallery = useCallback(() => {
    dragRef.current = null;
    setDragOffset(0);
    setIsDragging(false);
    setGallery(null);
    openerRef.current?.focus();
    openerRef.current = null;
  }, []);

  const stepGallery = useCallback((direction: number) => {
    setGallery((current) => {
      if (!current || current.project.images.length === 0) return current;
      const total = current.project.images.length;
      return { ...current, index: (current.index + direction + total) % total };
    });
  }, []);

  const endDrag = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, horizontal: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (!drag.horizontal) {
      if (Math.abs(deltaX) < DRAG_HINT_THRESHOLD && Math.abs(deltaY) < DRAG_HINT_THRESHOLD) return;
      // Let vertical gestures fall through instead of hijacking them.
      if (Math.abs(deltaY) >= Math.abs(deltaX)) {
        endDrag();
        return;
      }
      drag.horizontal = true;
    }

    setDragOffset(Math.max(-MAX_DRAG_OFFSET, Math.min(MAX_DRAG_OFFSET, deltaX)));
  }, [endDrag]);

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    endDrag();

    // A swipe ends with a click on the backdrop; ignore that one so swiping never closes the gallery.
    if (Math.abs(deltaX) >= DRAG_HINT_THRESHOLD) suppressCloseUntilRef.current = Date.now() + 400;
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD) stepGallery(deltaX < 0 ? 1 : -1);
  }, [endDrag, stepGallery]);

  const handleBackdropClick = useCallback(() => {
    if (Date.now() < suppressCloseUntilRef.current) return;
    closeGallery();
  }, [closeGallery]);

  useEffect(() => {
    if (!isGalleryOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeGallery();
      else if (event.key === "ArrowRight") stepGallery(1);
      else if (event.key === "ArrowLeft") stepGallery(-1);
    };

    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isGalleryOpen, closeGallery, stepGallery]);

  return (
    <>
      <div inert={isGalleryOpen ? true : undefined}>
        <section className="py-16">
          <div className="mx-auto w-[min(1120px,calc(100%-40px))]">
            <p className="text-base font-extrabold uppercase tracking-[0.16em] text-accent">Selected work</p>
            <h1 className="mt-5 max-w-[720px] font-display text-[clamp(2.3rem,6vw,4.7rem)] font-semibold leading-[0.98] tracking-[-0.07em] text-paper">A few things I&apos;ve<br /><span className="text-accent">helped bring to life.</span></h1>
            <p className="mt-8 max-w-[580px] text-base leading-7 text-muted">Real-world products across logistics, operations, data, and learning. Some details are intentionally kept private.</p>
          </div>
        </section>

        <section className="mx-auto w-[min(1120px,calc(100%-40px))] pb-20">
          <div className="mb-8 flex flex-wrap gap-2" aria-label="Filter projects">
            {filters.map((filter) => <button className={`rounded-full border px-3 py-2 text-base transition-colors ${activeFilter === filter ? "border-accent text-accent" : "border-line text-muted hover:border-accent hover:text-accent"}`} type="button" onClick={() => setActiveFilter(filter)} key={filter}>{filter}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-5 max-[820px]:grid-cols-1">
            {visibleProjects.map((project, index) => {
              const shotCount = project.images.length;
              const cover = project.images[0];

              return (
                <article className="group flex flex-col overflow-hidden rounded-[18px] border border-line bg-ink-soft" key={project.title}>
                  {cover ? (
                    <button
                      type="button"
                      onClick={() => openGallery(project, 0)}
                      className="relative block w-full cursor-pointer overflow-hidden bg-ink text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
                      aria-label={`View ${shotCount} ${project.title} screenshot${shotCount === 1 ? "" : "s"}`}
                      aria-haspopup="dialog"
                    >
                      <img
                        src={cover}
                        alt={`${project.title} interface preview`}
                        width={1600}
                        height={900}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[2/1] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[linear-gradient(to_bottom,rgba(12,17,29,0.8),transparent)]" />
                      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,rgba(12,17,29,0.94),rgba(12,17,29,0.4)_55%,transparent)]" />
                      <span className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 px-4 py-3">
                        <span className="size-2 rounded-full bg-paper/85" />
                        <span className="size-2 rounded-full bg-paper/55" />
                        <span className="size-2 rounded-full bg-paper/30" />
                        <span className="ml-auto text-[0.66rem] font-bold tracking-[0.14em] text-paper/75">PROJECT 0{index + 1}</span>
                      </span>
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3">
                        <span className="text-[0.72rem] font-extrabold uppercase tracking-[0.13em] text-accent">{project.category}</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/60 px-2.5 py-1 text-[0.68rem] font-bold text-paper backdrop-blur-sm transition-colors group-hover:border-accent group-hover:text-accent">
                          {shotCount} shot{shotCount === 1 ? "" : "s"}
                          <span aria-hidden="true">↗</span>
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div className="relative flex aspect-[2/1] flex-col justify-center overflow-hidden bg-[linear-gradient(140deg,#263b59,#161e2e)] px-[10%]">
                      <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 px-4 py-3">
                        <span className="size-2 rounded-full bg-paper/85" />
                        <span className="size-2 rounded-full bg-paper/55" />
                        <span className="size-2 rounded-full bg-paper/30" />
                        <span className="ml-auto text-[0.66rem] font-bold tracking-[0.14em] text-paper/75">PROJECT 0{index + 1}</span>
                      </div>
                      <span className="text-sm font-extrabold uppercase tracking-[0.13em] text-accent">{project.category}</span>
                      <strong className="mt-2 max-w-[240px] font-display text-3xl leading-[0.95] tracking-[-0.07em] text-paper">{project.title.split(" ").slice(0, 2).join(" ")}</strong>
                      <div className="mt-6 flex h-[42px] items-end gap-1"><span className="h-[45%] w-3 rounded-t bg-accent" /><span className="h-4/5 w-3 rounded-t bg-orange" /><span className="h-[62%] w-3 rounded-t bg-accent" /></div>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex justify-between gap-5 text-sm uppercase text-muted"><span>{project.company}</span><span>{project.year}</span></div>
                    <h2 className="mt-3 font-display text-[1.7rem] tracking-[-0.06em] text-paper">{project.title}</h2>
                    <p className="mt-2 min-h-[76px] text-sm leading-7 text-muted max-[560px]:min-h-0">{project.summary}</p>
                    <ul className="mt-5 flex flex-wrap gap-2">{project.stack.map((technology) => <li className="rounded-full border border-line px-2.5 py-1.5 text-xs text-muted" key={technology}>{technology}</li>)}</ul>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {activeGallery ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-ink/95 p-3 backdrop-blur-md max-[560px]:p-2"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeGallery.project.title} screenshots`}
          onClick={handleBackdropClick}
        >
          <div className="flex items-start justify-between gap-4 px-2 py-2" onClick={(event) => event.stopPropagation()}>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">{activeGallery.project.category}</p>
              <h2 className="mt-1 font-display text-xl leading-tight tracking-[-0.04em] text-paper">{activeGallery.project.title}</h2>
              <p className="mt-0.5 text-xs uppercase tracking-[0.08em] text-muted">{activeGallery.project.company} · {activeGallery.project.year}</p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                closeGallery();
              }}
              aria-label="Close screenshots"
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-base text-paper transition-colors hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>

          <div className="flex min-h-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                stepGallery(-1);
              }}
              aria-label="Previous screenshot"
              disabled={activeGallery.images.length < 2}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-paper transition-colors hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent disabled:cursor-default disabled:opacity-30 disabled:hover:border-line-strong disabled:hover:text-paper"
            >
              <span aria-hidden="true">←</span>
            </button>
            <div
              className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center overflow-hidden"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={endDrag}
            >
              <img
                src={activeGallery.images[activeGallery.index]}
                alt={`${activeGallery.project.title} screenshot ${activeGallery.index + 1} of ${activeGallery.images.length}`}
                draggable={false}
                style={{ transform: `translateX(${dragOffset}px)` }}
                className={`max-h-full max-w-full rounded-xl border border-line bg-ink-soft object-contain shadow-2xl ${isDragging ? "cursor-grabbing transition-none" : "cursor-grab transition-transform duration-200 ease-out"}`}
                onClick={(event) => event.stopPropagation()}
              />
            </div>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                stepGallery(1);
              }}
              aria-label="Next screenshot"
              disabled={activeGallery.images.length < 2}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong text-paper transition-colors hover:border-accent hover:text-accent focus-visible:border-accent focus-visible:text-accent disabled:cursor-default disabled:opacity-30 disabled:hover:border-line-strong disabled:hover:text-paper"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-2 py-3" onClick={(event) => event.stopPropagation()}>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{activeGallery.index + 1} / {activeGallery.images.length}</span>
            <div className="flex items-center gap-2">
              {activeGallery.images.map((image, imageIndex) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setGallery({ project: activeGallery.project, index: imageIndex })}
                  aria-label={`Show screenshot ${imageIndex + 1}`}
                  aria-current={imageIndex === activeGallery.index}
                  className={`size-2.5 cursor-pointer rounded-full transition-colors ${imageIndex === activeGallery.index ? "bg-accent" : "bg-paper/25 hover:bg-paper/60"}`}
                />
              ))}
            </div>
            {activeGallery.images.length > 1 ? <span className="text-[0.66rem] font-bold uppercase tracking-[0.14em] text-muted/60">Drag or swipe</span> : null}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Work;
