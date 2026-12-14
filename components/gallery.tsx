'use client'

import { ChevronLeft, ChevronRight, Download, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useId, useRef, useState } from 'react'
import type { Artwork } from '@/lib/library'

const batchSize = 9

export function Gallery({ images }: { images: Artwork[] }) {
  const [category, setCategory] = useState('All')
  const [limit, setLimit] = useState(batchSize)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const titleId = useId()
  const categories = ['All', ...Array.from(new Set(images.map((image) => image.category))).filter((name) => name !== 'All').sort()]
  const visible = images.filter((image) => category === 'All' || image.category === category)
  const activeIndex = visible.findIndex((image) => image.id === activeId)
  const active = visible[activeIndex]
  const opened = Boolean(active)

  useEffect(() => {
    const dialog = modal.current
    if (!opened || !dialog) return
    dialog.showModal()
    return () => {
      dialog.close()
      opener.current?.focus({ preventScroll: true })
    }
  }, [opened])

  function move(direction: number) {
    if (!visible.length) return
    setActiveId(visible[(activeIndex + direction + visible.length) % visible.length].id)
    setZoomed(false)
  }

  return (
    <section className="library section" id="library" aria-labelledby="library-title">
      <div className="frame">
        <div className="section-header">
          <h2 id="library-title" data-reveal>Library<span>.</span></h2>
          <p>Posters, stills and fan edits. Download the original files.</p>
        </div>
        {images.length ? (
          <>
            <div className="gallery-toolbar">
              <div className="filters" role="group" aria-label="Filter images">
                {categories.map((item) => (
                  <button type="button" key={item} aria-pressed={item === category} onClick={() => { setCategory(item); setLimit(batchSize) }}>
                    {item}
                  </button>
                ))}
              </div>
              <span className="micro gallery-count" role="status">{visible.length} {visible.length === 1 ? 'image' : 'images'}</span>
            </div>
            <div className="masonry" key={category}>
              {visible.slice(0, limit).map((image) => (
                <figure key={image.id} className="artwork">
                  <button
                    className="artwork-image"
                    aria-label={'View ' + image.caption}
                    type="button"
                    onClick={(event) => {
                      opener.current = event.currentTarget
                      setZoomed(false)
                      setActiveId(image.id)
                    }}
                  >
                    <Image
                      src={image.src}
                      width={image.width}
                      height={image.height}
                      alt={image.caption}
                      placeholder={image.blur ? 'blur' : 'empty'}
                      blurDataURL={image.blur}
                      sizes="(max-width: 560px) 46vw, (max-width: 900px) 30vw, 23vw"
                    />
                    <span className="artwork-open"><Maximize2 size={17} aria-hidden /></span>
                  </button>
                  <figcaption>
                    <div><span>{image.caption}</span>{image.credit && <small>{image.credit}</small>}</div>
                    <a href={image.original} download={image.downloadName} className="icon-button" aria-label={'Download ' + image.caption}><Download size={17} aria-hidden /></a>
                  </figcaption>
                </figure>
              ))}
            </div>
            {limit < visible.length && <button type="button" className="button button-outline gallery-more" onClick={() => setLimit(limit + batchSize)}>Show more images</button>}
          </>
        ) : <p>Images will appear here when they are added to the library.</p>}
      </div>
      <dialog
        ref={modal}
        className="lightbox"
        aria-labelledby={titleId}
        data-lenis-prevent
        onCancel={(event) => { event.preventDefault(); setActiveId(null) }}
        onClick={(event) => { if (event.target === event.currentTarget) setActiveId(null) }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            move(event.key === 'ArrowLeft' ? -1 : 1)
          }
        }}
      >
        {active && (
          <div className="lightbox-inner">
            <div className="lightbox-bar">
              <div><h3 id={titleId}>{active.caption}</h3>{active.credit && <p>{active.credit}</p>}</div>
              <div className="lightbox-tools">
                <a className="icon-button" href={active.original} download={active.downloadName} aria-label={'Download ' + active.caption}><Download size={20} aria-hidden /></a>
                <button className="icon-button" type="button" aria-label={zoomed ? 'Zoom out' : 'Zoom in'} aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
                  {zoomed ? <ZoomOut size={20} aria-hidden /> : <ZoomIn size={20} aria-hidden />}
                </button>
                <button className="icon-button" type="button" aria-label="Close lightbox" onClick={() => setActiveId(null)} autoFocus><X size={22} aria-hidden /></button>
              </div>
            </div>
            <div
              className={'lightbox-media' + (zoomed ? ' zoomed' : '')}
              onTouchStart={(event) => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY } }}
              onTouchEnd={(event) => {
                if (!touch.current || zoomed) return
                const deltaX = event.changedTouches[0].clientX - touch.current.x
                const deltaY = event.changedTouches[0].clientY - touch.current.y
                if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY)) move(deltaX < 0 ? 1 : -1)
                touch.current = null
              }}
            >
              <Image
                key={active.id}
                src={zoomed ? active.full ?? active.original : active.src}
                width={active.width}
                height={active.height}
                alt={active.caption}
                sizes="95vw"
                placeholder={active.blur ? 'blur' : 'empty'}
                blurDataURL={active.blur}
                unoptimized={zoomed}
              />
            </div>
            <div className="lightbox-controls">
              <button type="button" className="icon-button" aria-label="Previous image" onClick={() => move(-1)} disabled={visible.length < 2}><ChevronLeft size={23} aria-hidden /></button>
              <span className="micro" aria-live="polite">{activeIndex + 1} / {visible.length}</span>
              <button type="button" className="icon-button" aria-label="Next image" onClick={() => move(1)} disabled={visible.length < 2}><ChevronRight size={23} aria-hidden /></button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
