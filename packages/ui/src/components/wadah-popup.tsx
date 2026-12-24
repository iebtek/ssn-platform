"use client"

import * as React from "react"

const KonteksWadahPopup = React.createContext<HTMLElement | null>(null)

function useWadahPopup() {
  return React.useContext(KonteksWadahPopup)
}

function useDaftarDalamPopup() {
  const [wadah, setWadah] = React.useState<HTMLDivElement | null>(null)
  const terbukaSaatTekan = React.useRef(false)

  React.useEffect(() => {
    if (!wadah) return
    const catat = () => { terbukaSaatTekan.current = Boolean(wadah.querySelector("[data-open]")) }
    // Radix merebut fokus bila daftar menutup saat fokus sedang berpindah.
    const pindahFokus = ({ target }: MouseEvent) => {
      if (!wadah.querySelector("[data-open]") || !(target instanceof Element) || wadah.contains(target)) return
      if (wadah.parentElement?.contains(target))
        target.closest<HTMLElement>("input, textarea, select, button, a[href], [tabindex]")?.focus()
    }
    document.addEventListener("pointerdown", catat, true)
    document.addEventListener("mousedown", pindahFokus, true)
    return () => {
      document.removeEventListener("pointerdown", catat, true)
      document.removeEventListener("mousedown", pindahFokus, true)
    }
  }, [wadah])

  return {
    tahanEscape(event: Event) {
      if (wadah?.querySelector("[data-open]")) event.preventDefault()
    },
    tahanKlikLuar(event: Event) {
      if (terbukaSaatTekan.current) event.preventDefault()
    },
    isi(children: React.ReactNode) {
      return (
        <KonteksWadahPopup.Provider value={wadah}>
          {children}
          <div ref={setWadah} data-wadah-popup className="absolute top-0 left-0 w-full" />
        </KonteksWadahPopup.Provider>
      )
    },
  }
}

export { KonteksWadahPopup, useDaftarDalamPopup, useWadahPopup }
