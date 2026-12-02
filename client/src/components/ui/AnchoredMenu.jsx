import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// A dropdown anchored to its trigger but positioned against the viewport.
// Table rows live inside an overflow-x-auto wrapper, which clips any normally
// positioned popover, so the menu is rendered fixed and measured on open.
//
// It is also portalled to <body>, which is not optional: backdrop-filter,
// filter and transform each make an element a containing block for fixed
// descendants, so a menu left in place inside the backdrop-blurred top bar
// would resolve its coordinates against that bar rather than the viewport.
export function AnchoredMenu({ renderTrigger, children, align = 'left', width = 180 }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const preferred = align === 'right' ? rect.right - width : rect.left
    setPos({
      top: rect.bottom + 4,
      left: Math.max(8, Math.min(preferred, window.innerWidth - width - 8)),
    })
  }, [align, width])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return

    function handlePointerDown(e) {
      if (menuRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return
      setOpen(false)
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    // Fixed positioning means a scroll or resize would strand the menu beside
    // nothing, so close it rather than chase the trigger around.
    function handleReflow() {
      setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleReflow)
    window.addEventListener('scroll', handleReflow, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleReflow)
      window.removeEventListener('scroll', handleReflow, true)
    }
  }, [open])

  return (
    <>
      <span ref={triggerRef} className="inline-flex">
        {renderTrigger({ open, toggle: () => setOpen((o) => !o) })}
      </span>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: 'fixed', top: pos.top, left: pos.left, width }}
            className="z-50 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          >
            {children(() => setOpen(false))}
          </div>,
          document.body
        )}
    </>
  )
}

export function MenuItem({ icon: Icon, children, danger = false, ...props }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'
      }`}
      {...props}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  )
}
