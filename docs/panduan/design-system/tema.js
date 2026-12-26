/* Dipasang di <head> semua halaman Hub: tone warna, mode gelap, dan bilah atas. */
(() => {
  const akar = document.documentElement;
  const asal = document.currentScript.src;
  const alamat = (p) => new URL(p, asal).href;

  // localStorage bisa tidak ada atau ditolak. window.name jadi cadangan di tab yang sama.
  const titipan = () => { try { return JSON.parse(window.name.replace(/^ssn-hub:/, "")) || {}; } catch { return {}; } };
  const baca = (k) => { try { const v = localStorage.getItem(k); if (v) return v; } catch {} return titipan()[k]; };
  const simpan = (k, v) => {
    try { localStorage.setItem(k, v); } catch {}
    window.name = "ssn-hub:" + JSON.stringify({ ...titipan(), [k]: v });
  };

  let tone = baca("ssn-hub-tone") === "snara" ? "snara" : "seblak";
  let gelap = baca("ssn-hub-tema") === "gelap";
  const pasang = () => {
    akar.dataset.tone = tone;
    akar.classList.toggle("gelap", gelap);
    for (const b of document.querySelectorAll("[data-pilih-tone]")) b.setAttribute("aria-pressed", b.dataset.pilihTone === tone);
    const g = document.querySelector("[data-mode-gelap]");
    if (g) { g.setAttribute("aria-pressed", gelap); g.textContent = gelap ? "Mode terang" : "Mode gelap"; }
  };
  pasang();

  addEventListener("DOMContentLoaded", () => {
    const halaman = [
      ["index.html", "Hub"], ["../referensi-kartu/desain-kartu-ringkasan.html", "Kartu ringkasan"],
      ["tabel.html", "Tabel"], ["status.html", "Label status"], ["filter-pagination.html", "Filter & pagination"],
      ["tombol-aksi.html", "Tombol & aksi"], ["langkah-proses.html", "Langkah proses"], ["animasi-transisi.html", "Animasi dan transisi"],
    ];
    const ini = location.pathname.split("/").pop() || "index.html";
    const nav = document.createElement("nav");
    nav.className = "atas";
    nav.setAttribute("aria-label", "Halaman design system");
    nav.innerHTML = halaman.map(([p, nama]) => {
      const aktif = p.split("/").pop() === ini;
      return `<a href="${alamat(p)}"${aktif ? ' class="on" aria-current="page"' : ""}>${nama.replace("&", "&amp;")}</a>`;
    }).join("") +
      `<div class="nav-tema">
        <span class="logo"><img class="hanya-seblak" src="${alamat("brand/maskot.png")}" alt="Logo Seblak Ngambek"><img class="hanya-snara" src="${alamat("brand/logo-snara-food-simbol.png")}" alt="Logo Snara Food"></span>
        <div role="group" aria-label="Tone warna">
          <button type="button" data-pilih-tone="seblak"><i style="background:#C8102E"></i>Seblak Ngambek</button>
          <button type="button" data-pilih-tone="snara"><i style="background:#FD5720"></i>CK / Snara Food</button>
        </div>
        <button type="button" data-mode-gelap></button>
      </div>`;
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pilihTone) simpan("ssn-hub-tone", tone = b.dataset.pilihTone);
      else { gelap = !gelap; simpan("ssn-hub-tema", gelap ? "gelap" : "terang"); }
      pasang();
    });
    document.body.prepend(nav);
    // Sakelar contoh di halaman.
    document.addEventListener("click", (e) => {
      const s = e.target.closest("[role=switch]");
      if (s) s.setAttribute("aria-checked", s.getAttribute("aria-checked") !== "true");
    });
    pasang();
  });
})();
