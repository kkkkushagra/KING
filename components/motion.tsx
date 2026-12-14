'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export function Motion() {
  const router = useRouter()
  useEffect(() => {
    const update = () => {
      if (document.visibilityState === 'visible') router.refresh()
    }
    const interval = setInterval(update, 12 * 60 * 1000)
    return () => clearInterval(interval)
  }, [router])

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = matchMedia('(hover: hover) and (pointer: fine)')
    let disposed = false
    let generation = 0
    let cancelMotion: (() => void) | undefined
    let cursorCleanup: (() => void) | undefined
    const timer = setTimeout(enable, 1000)

    async function enable() {
      const request = ++generation
      cancelMotion?.()
      cursorCleanup?.()
      if (reduced.matches || disposed) return
      if (!desktop.matches) {
        const observer = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            entry.target.classList.add('headline-revealed')
            observer.unobserve(entry.target)
          }
        }, { threshold: .2 })
        for (const heading of document.querySelectorAll('[data-reveal]')) {
          if (heading.getBoundingClientRect().top > window.innerHeight) observer.observe(heading)
        }
        cancelMotion = () => observer.disconnect()
        return
      }

      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'), import('gsap'), import('gsap/ScrollTrigger'),
      ])
      if (disposed || request !== generation) return
      gsap.registerPlugin(ScrollTrigger)
      const lenis = new Lenis({ anchors: { offset: -8 }, smoothWheel: true })
      const tick = (time: number) => lenis.raf(time * 1000)
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(tick)
      const animations = gsap.context(() => {
        for (const heading of document.querySelectorAll('[data-reveal]')) {
          if (heading.getBoundingClientRect().top < window.innerHeight) continue
          gsap.fromTo(heading, { clipPath: 'inset(0 0 100% 0)', y: 20 }, {
            clipPath: 'inset(0 0 0 0)', y: 0, duration: .75, ease: 'power3.out',
            scrollTrigger: { trigger: heading, start: 'top 94%', once: true },
          })
        }
      })
      cancelMotion = () => {
        gsap.ticker.remove(tick)
        animations.revert()
        lenis.destroy()
      }
      if (desktop.matches) {
        const cursor = document.querySelector<HTMLElement>('.custom-cursor')
        const listener = new AbortController()
        if (cursor) {
          const moveX = gsap.quickTo(cursor, 'x', { duration: .22 })
          const moveY = gsap.quickTo(cursor, 'y', { duration: .22 })
          let button: HTMLElement | null = null
          const reset = () => {
            if (button) gsap.to(button, { x: 0, y: 0, duration: .2, overwrite: true })
            button = null
          }
          document.addEventListener('pointermove', (event) => {
            if (event.pointerType !== 'mouse') return
            cursor.dataset.visible = 'true'
            moveX(event.clientX)
            moveY(event.clientY)
            const target = event.target instanceof Element ? event.target.closest<HTMLElement>('a, button') : null
            cursor.toggleAttribute('data-active', Boolean(target))
            const magnetic = target?.hasAttribute('data-magnetic') ? target : null
            if (magnetic !== button) reset()
            if (magnetic) {
              button = magnetic
              const box = button.getBoundingClientRect()
              gsap.to(button, {
                x: (event.clientX - box.left - box.width / 2) * .11,
                y: (event.clientY - box.top - box.height / 2) * .16,
                duration: .22, overwrite: true,
              })
            }
          }, { passive: true, signal: listener.signal })
          document.documentElement.addEventListener('pointerleave', () => {
            cursor.dataset.visible = 'false'
            reset()
          }, { signal: listener.signal })
          cursorCleanup = () => {
            reset()
            cursor.dataset.visible = 'false'
            listener.abort()
          }
        }
      }
    }

    reduced.addEventListener('change', enable)
    desktop.addEventListener('change', enable)
    return () => {
      disposed = true
      clearTimeout(timer)
      reduced.removeEventListener('change', enable)
      desktop.removeEventListener('change', enable)
      cursorCleanup?.()
      cancelMotion?.()
    }
  }, [])

  return <div className="custom-cursor" aria-hidden="true"><i /></div>
}
