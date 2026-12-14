'use client'

import { Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function ShareButton({ label = 'Share' }: { label?: string }) {
  const [message, setMessage] = useState('')
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timeout.current), [])

  async function share() {
    const url = window.location.origin + window.location.pathname
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url })
        return
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied')
    } catch {
      setMessage(url)
    }
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => setMessage(''), 4500)
  }

  return (
    <div className="share-wrap">
      <button className="button button-outline share-button" type="button" onClick={share} data-magnetic>
        <Share2 size={15} aria-hidden /> {label}
      </button>
      <span className={message ? 'share-status' : 'sr-only'} role="status">{message}</span>
    </div>
  )
}
