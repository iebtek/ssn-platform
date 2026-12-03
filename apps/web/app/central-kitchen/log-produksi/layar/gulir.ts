"use client";

import { useEffect, type RefObject } from "react";

export function useGulirMonitor(wadah: RefObject<HTMLElement | null>, aktif: boolean) {
  useEffect(() => {
    const area = wadah.current;
    if (!aktif || !area) return;
    const gerak = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let jedaSampai = 0;
    let dasarSejak: number | undefined;
    let posisiOtomatis = area.scrollTop;
    function jeda() {
      jedaSampai = Date.now() + 30_000;
      dasarSejak = undefined;
    }
    function cekGulir() {
      if (area && Math.abs(area.scrollTop - posisiOtomatis) > 1) jeda();
    }
    function atur() {
      window.clearInterval(timer);
      if (!area || gerak.matches || area.scrollHeight <= area.clientHeight) return;
      timer = window.setInterval(() => {
        const kini = Date.now();
        if (document.hidden || gerak.matches || kini < jedaSampai) return;
        const dasar = area.scrollHeight - area.clientHeight;
        if (area.scrollTop < dasar - 1) {
          dasarSejak = undefined;
          area.scrollTop += 1;
        } else if (dasarSejak === undefined) {
          dasarSejak = kini;
        } else if (kini - dasarSejak >= 5_000) {
          area.scrollTop = 0;
          dasarSejak = undefined;
        }
        posisiOtomatis = area.scrollTop;
      }, 50);
    }
    const ukuran = new ResizeObserver(atur);
    ukuran.observe(area);
    if (area.firstElementChild) ukuran.observe(area.firstElementChild);
    gerak.addEventListener("change", atur);
    area.addEventListener("scroll", cekGulir, { passive: true });
    const interaksi = ["wheel", "pointerdown", "touchstart", "keydown"] as const;
    interaksi.forEach((event) => area.addEventListener(event, jeda, { passive: true }));
    return () => {
      ukuran.disconnect();
      window.clearInterval(timer);
      gerak.removeEventListener("change", atur);
      area.removeEventListener("scroll", cekGulir);
      interaksi.forEach((event) => area.removeEventListener(event, jeda));
    };
  }, [wadah, aktif]);
}
