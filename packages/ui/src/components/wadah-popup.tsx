"use client"

import * as React from "react"

const KonteksWadahPopup = React.createContext<HTMLElement | null>(null)

function useWadahPopup() {
  return React.useContext(KonteksWadahPopup)
}

function useDaftarDalamPopup() {
  const [wadah, setWadah] = React.useState<HTMLDivElement | null>(null)
  return {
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
