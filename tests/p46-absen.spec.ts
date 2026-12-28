import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storageUji, storagePeran } from "./local-auth.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";
import { ukurBilah } from "./p14z-bilah";

const alamat = "/outlet/absen/";
const jalur = portJalur();
const opsiContext = (info: TestInfo) => ({
  baseURL: info.project.use.baseURL, viewport: info.project.use.viewport, isMobile: info.project.use.isMobile,
  hasTouch: info.project.use.hasTouch, reducedMotion: "reduce" as const, colorScheme: "light" as const,
});
const hariWib = "(statement_timestamp() at time zone 'Asia/Jakarta')::date";

function sql(query: string) {
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Tes P46 memerlukan Supabase lokal.");
  }
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
    { input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

async function fixture(teman = 0, pulangCepat = false, peran: "crew" | "owner" = "crew", nama = "Crew Uji P46") {
  const kode = randomUUID().slice(0, 8);
  const uid = randomUUID(), sid = randomUUID(), token = randomBytes(6).toString("hex");
  const outlet = "U" + kode.slice(0, 5), crew = "P46-" + kode;
  sql(`begin;
    insert into hrd.outlet(id,nama) values('${outlet}','Outlet Uji ${kode.slice(0, 5)}');
    insert into hrd.titik_logistik(outlet_id,lintang,bujur,radius_meter) values('${outlet}',0,0,100);
    insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
      batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
      values('${outlet}','1900-01-01','10:15','${pulangCepat ? "23:59" : "22:15"}',5,${pulangCepat ? 0 : 1335},'per_hari',10000);
    insert into public.undangan(alamat,peran) values('qa-p46-${kode}'||chr(64)||'gmail.com','${peran}');
    insert into auth.users(id,email,instance_id,aud,role,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data,
      confirmation_token,recovery_token,email_change,email_change_token_new)
    values('${uid}','qa-p46-${kode}'||chr(64)||'gmail.com','00000000-0000-0000-0000-000000000000',
      'authenticated','authenticated',now(),now(),now(),'{"provider":"google","providers":["google"]}','{"full_name":"Crew Uji P46"}','','','','');
    insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
    values('${crew}','${uid}','${outlet}','${nama}','Staff',true);
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
    select '${crew}-'||i,'${outlet}','Teman Uji '||lpad(i::text,2,'0'),'Staff',true from generate_series(1,${teman}) i;
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
    select gen_random_uuid(),'masuk','${crew}','${crew}-2','${outlet}',${hariWib},now()-interval '37 minutes',now(),false,
      'dalam_radius','fixture-${kode}',false where ${teman}>=2;
    insert into auth.sessions(id,user_id,aal,created_at,updated_at) values('${sid}','${uid}','aal1',now(),now());
    insert into auth.refresh_tokens(instance_id,token,user_id,session_id,revoked,created_at,updated_at)
    values('00000000-0000-0000-0000-000000000000','${token}','${uid}','${sid}',false,now(),now());
    commit;`);
  const respons = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: token }),
  });
  if (!respons.ok) {
    const galat = await respons.json();
    throw new Error("Sesi Crew lokal gagal dibuat (" + respons.status + ", " + galat.error_code + ").");
  }
  const session = await respons.json();
  session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
  return { crew, outlet, session, storageState: storageUji(session) };
}

async function tiruanHP(page: Page, { tolakKamera = false, gpsGagal = false, gpsLuar = false, gpsGagalAwal = 0 } = {}) {
  await page.addInitScript(({ tolakKamera, gpsGagal, gpsLuar, gpsGagalAwal }) => {
    const kameraLog: { event: string; readyState: number; tracks: string[] }[] = [];
    Object.defineProperty(window, "__p46KameraLog", { value: kameraLog, configurable: true });
    for (const event of ["loadedmetadata", "playing", "pause"]) {
      document.addEventListener(event, (kejadian) => {
        const video = kejadian.target instanceof HTMLVideoElement ? kejadian.target : undefined;
        const aliran = video?.srcObject instanceof MediaStream ? video.srcObject : undefined;
        kameraLog.push({
          event,
          readyState: video?.readyState ?? -1,
          tracks: aliran?.getTracks().map((track) => track.readyState) ?? [],
        });
      }, true);
    }
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      async getUserMedia() {
        if (tolakKamera && !sessionStorage.getItem("p46-kamera-uji")) {
          sessionStorage.setItem("p46-kamera-uji", "sudah");
          throw new DOMException("Izin uji", "NotAllowedError");
        }
        const kanvas = document.createElement("canvas");
        kanvas.width = 320;
        kanvas.height = 480;
        const gambar = kanvas.getContext("2d")!;
        let selang = false;
        function lukis() {
          // Ubah warna sedikit tiap bingkai agar WebKit memicu onPlaying.
          gambar.fillStyle = selang ? "#7b6d60" : "#73665a";
          gambar.fillRect(0, 0, 320, 480);
          gambar.fillStyle = "#dbc6b0";
          gambar.beginPath();
          gambar.ellipse(160, 210, 54, 70, 0, 0, Math.PI * 2);
          gambar.fill();
          gambar.fillStyle = "#616979";
          gambar.fillRect(82, 294, 156, 140);
          selang = !selang;
        }
        // Isi kanvas sebelum captureStream agar bingkai pertama langsung tersedia.
        lukis();
        const gerak = kanvas.captureStream(0);
        const [track] = gerak.getVideoTracks() as CanvasCaptureMediaStreamTrack[];
        const frame = window.setInterval(() => {
          // Minta bingkai sebelum melukis agar WebKit menangkap perubahan yang sama.
          track.requestFrame();
          lukis();
        }, 100);
        const stop = track.stop.bind(track);
        track.stop = () => { window.clearInterval(frame); stop(); };
        return gerak;
      },
    } });
    let panggilanGps = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition(ok: PositionCallback, gagal: PositionErrorCallback) {
        if (gpsGagal || ++panggilanGps <= gpsGagalAwal) gagal({ code: 2 } as GeolocationPositionError);
        else ok({ coords: { latitude: 0, longitude: gpsLuar ? 0.01 : 0, accuracy: 5 } } as GeolocationPosition);
      },
    } });
  }, { tolakKamera, gpsGagal, gpsLuar, gpsGagalAwal });
}

async function diagnosisKamera(page: Page, label: string) {
  const hasil = await page.evaluate((nama) => {
    const video = document.querySelector('[role="dialog"] video') as HTMLVideoElement | null;
    const aliran = video?.srcObject instanceof MediaStream ? video.srcObject : undefined;
    const kameraLog = (window as Window & {
      __p46KameraLog?: { event: string; readyState: number; tracks: string[] }[];
    }).__p46KameraLog ?? [];
    return {
      label: nama,
      daring: navigator.onLine,
      events: kameraLog.splice(0),
      readyState: video?.readyState ?? -1,
      paused: video?.paused ?? true,
      currentTime: video?.currentTime ?? 0,
      tracks: aliran?.getTracks().map((track) => track.readyState) ?? [],
    };
  }, label);
  console.log(JSON.stringify({ diagnosis: "P131-P46", ...hasil }));
}

async function diagnosisKameraAman(page: Page, label: string) {
  try {
    await diagnosisKamera(page, label);
  } catch (error) {
    console.log(JSON.stringify({ diagnosis: "P131-P46-gagal-merekam", pesan: String(error) }));
  }
}

async function bukti(page: Page, info: TestInfo, layar: string, tinjauan = false) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!(tinjauan ? process.env.P46_BUKTI_TINJAU : process.env.P46_BUKTI) || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p46";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + layar + "-" + lebar + ".png", animations: "disabled" });
}

async function selfie(page: Page, info: TestInfo, catat = false, diagnosis = "") {
  const kamera = page.getByRole("dialog");
  const video = kamera.locator("video");
  const potret = kamera.getByRole("button", { name: "Potret" });
  try {
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) =>
      !el.paused && el.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA,
    ), { message: "Video kamera tiruan mulai memutar bingkai" }).toBe(true);
    await expect(potret).toBeEnabled();
  } catch (error) {
    await diagnosisKameraAman(page, diagnosis || "Potret gagal aktif");
    throw error;
  }
  if (diagnosis) await diagnosisKameraAman(page, diagnosis);
  if (catat) {
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
    await bukti(page, info, "absen-kamera");
  }
  await potret.click();
  await expect(kamera.getByRole("img", { name: "Pratinjau selfie" })).toBeVisible();
  if (catat) await bukti(page, info, "absen-foto");
  await kamera.getByRole("button", { name: "Pakai foto" }).click();
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
}

test("P46 · masuk, izin kamera, pengumuman wajib, pulang dan durasi", async ({ browser }, info) => {
  const uji = await fixture();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page, { tolakKamera: true });
    const rpcHari = "**/rpc/hrd_absen_hari";
    await page.route(rpcHari, (route) => route.fulfill({ status: 503, json: { code: "PGRST000" } }));
    await page.goto(alamat);
    await expect(page.getByRole("alert").filter({ hasText: "Data absen belum bisa dibuka." })).toBeVisible();
    const bilah = page.getByRole("region", { name: "Aksi absen" });
    await ukurBilah(bilah);
    await bukti(page, info, "bilah-muat-ulang", true);
    await page.unroute(rpcHari);
    await bilah.getByRole("button", { name: "Coba lagi" }).click();
    const masuk = page.getByRole("button", { name: "Absen masuk", exact: true });
    const kartuShift = page.getByRole("region", { name: "Jam kerja hari ini" });
    await expect(kartuShift.getByRole("button", { name: "Absen masuk", exact: true })).toBeEnabled();
    await bukti(page, info, "bilah-depan");
    await expect(page.getByText("Sinyal hilang.")).toHaveCount(0);
    await bukti(page, info, "absen");
    await masuk.click();
    await expect(page.getByRole("heading", { name: "Izinkan kamera" })).toBeVisible();
    await bukti(page, info, "absen-izin");
    await page.getByRole("button", { name: "Coba lagi" }).click();
    await selfie(page, info, true, "selfie pertama daring");
    await ukurBilah(page.locator("[data-bilah-aksi]").filter({
      has: page.getByRole("button", { name: "Kirim", exact: true }),
    }));
    await expect(page.getByText("Dalam radius", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/Alasan:/)).toHaveCount(0);
    const ringkasan = await page.getByRole("heading", { name: "Ringkasan" }).boundingBox();
    const foto = await page.getByRole("img", { name: "Selfie untuk absen" }).boundingBox();
    expect(ringkasan && foto).toBeTruthy();
    if (page.viewportSize()!.width === 360) expect(ringkasan!.y).toBeGreaterThan(foto!.y + foto!.height);
    else expect(ringkasan!.x).toBeGreaterThan(foto!.x + foto!.width);
    await bukti(page, info, "absen1");
    await page.getByRole("button", { name: "Kirim", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Absen" }).click();
    await expect(kartuShift.getByRole("button", { name: "Absen pulang", exact: true })).toBeEnabled();
    await bukti(page, info, "absen-pulang");

    const id = randomUUID();
    sql(`insert into hrd.broadcast(id,judul,isi,target,wajib,batas,pengirim_peran)
      values('${id}','Pengumuman uji P46','Baca pengumuman ini.','semua',true,${hariWib},'hrd');
      insert into hrd.broadcast_penerima(broadcast_id,karyawan_id) values('${id}','${uji.crew}');`);
    await page.reload();
    await page.getByRole("dialog", { name: "Pengumuman uji P46" }).getByRole("button", { name: "Nanti" }).click();
    await page.getByRole("button", { name: "Absen pulang", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Konfirmasi pengumuman" });
    await expect(dialog).toContainText("Pengumuman uji P46");
    await bukti(page, info, "pulangtahan");
    await dialog.getByRole("link", { name: "Buka pengumuman" }).click();
    await page.getByRole("button", { name: "Saya sudah membaca" }).click();
    await expect(page.getByText(/konfirmasi tercatat/)).toBeVisible();
    await page.goto(alamat);
    await page.getByRole("button", { name: "Absen pulang", exact: true }).click();
    await selfie(page, info, false, "selfie kedua daring");
    await expect(page.getByRole("heading", { name: "Pulang cepat", exact: true })).toHaveCount(0);
    await bukti(page, info, "pulang1");
    await page.getByRole("button", { name: "Kirim", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toHaveCount(1);
    await expect(page.getByText(/Absen pulang · kerja \d+ j \d+ m/)).toBeVisible();
    await bukti(page, info, "pulang2");
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}' and waktu=diterima_pada and not offline`)).toBe("2");
    const fotoPrivat = sql(`select foto from hrd.absen_kejadian where subjek_id='${uji.crew}' and jenis='masuk'`);
    const storage = process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object";
    const anonim = await context.request.get(storage + "/public/hrd-absensi/" + fotoPrivat);
    expect(anonim.ok()).toBe(false);
    const bertanda = await context.request.post(storage + "/sign/hrd-absensi/" + fotoPrivat, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + uji.session.access_token },
      data: { expiresIn: 120 },
    });
    expect(bertanda.ok()).toBe(true);
  } finally { await context.close(); }
});

test("P46 · offline, otomatis sinkron dan dua kiriman serentak tetap satu kejadian", async ({ browser }, info) => {
  const uji = await fixture();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto(alamat);
    const tombol = page.getByRole("button", { name: "Absen masuk", exact: true });
    await expect(tombol).toBeEnabled();
    await context.setOffline(true);
    await expect(page.getByText("Sinyal hilang.")).toBeVisible();
    await bukti(page, info, "absen-offline");
    await tombol.click();
    await selfie(page, info);
    await page.getByRole("button", { name: "Kirim", exact: true }).click();
    await expect(page.getByText("Absen tertunda sampai server menerima kiriman.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Absen pulang", exact: true })).toBeEnabled();
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}'`)).toBe("0");

    let selesai = false;
    await page.route("**/rpc/hrd_catat_absen", async (route) => {
      const [satu, dua] = await Promise.all([route.fetch(), route.fetch()]);
      expect(satu.ok() && dua.ok()).toBe(true);
      expect(await satu.json()).toEqual(await dua.json());
      selesai = true;
      await route.fulfill({ response: satu });
    });
    await context.setOffline(false);
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    expect(selesai).toBe(true);
    await page.getByRole("link", { name: "Kembali ke Absen" }).click();
    await expect(page.getByText("Absen tertunda sampai server menerima kiriman.")).toHaveCount(0);
    await expect(page.getByText("Sinyal hilang.")).toHaveCount(0);
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}'
      and offline and perlu_dicek and waktu_hp is not null and diterima_pada>=waktu`)).toBe("1");
  } finally { await context.close(); }
});

test("P46 · daftar teman, foto wakil, GPS gagal dan pulang cepat Izin", async ({ browser }, info) => {
  const uji = await fixture(27, true);
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page, { gpsGagal: true });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Absenkan teman" }).click();
    const tabel = page.getByRole("table", { name: "Pilih teman" });
    const navigasi = page.getByRole("navigation", { name: "Pagination tabel" });
    await expect(navigasi).toBeVisible();
    const jarakKakiTabel = await navigasi.evaluate((el) =>
      el.parentElement!.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom);
    expect(Math.abs(jarakKakiTabel)).toBeLessThanOrEqual(2);
    await expect(tabel.getByRole("columnheader")).toHaveText(["Nama", "Jam Outlet", "Status", "Aksi"]);
    expect(await tabel.locator("th").first().evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    expect(await tabel.locator("th").last().evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    await expect(page.getByRole("button", { name: "Absen masuk Teman Uji 01" })).toBeVisible();
    const pulang = page.getByRole("button", { name: "Absen pulang Teman Uji 02" });
    await expect(pulang).toBeVisible();
    await bukti(page, info, "teman1");
    await page.getByRole("searchbox", { name: "Cari nama" }).fill("Teman Uji 02");
    await expect(navigasi).toHaveCount(0);
    await pulang.click();
    await expect(page.getByRole("dialog", { name: "Absen pulang · Teman Uji 02" })).toBeVisible();
    await selfie(page, info);
    const kirim = page.getByRole("button", { name: "Kirim absen" });
    await expect(kirim).toBeDisabled();
    await page.getByRole("radio", { name: "Izin" }).click();
    await expect(page.getByLabel("Alasan izin")).toBeVisible();
    await page.getByLabel(/Alasan:/).fill("GPS belum terbaca");
    await page.getByLabel("Alasan absenkan teman").fill("Perangkat teman rusak");
    await expect(kirim).toBeDisabled();
    await page.getByLabel("Alasan izin").fill("Keperluan keluarga");
    await expect(kirim).toBeEnabled();
    await bukti(page, info, "teman2");
    const langkah = page.getByRole("list", { name: "Langkah" }).getByRole("listitem");
    const bulatanSelesai = langkah.first().locator("span").first();
    const hijau = await bulatanSelesai.evaluate((el) => getComputedStyle(el).backgroundColor);
    await expect(langkah.first().getByText("Selesai", { exact: true })).toHaveCSS("color", hijau);
    expect(await langkah.first().evaluate((el) => getComputedStyle(el, "::before").backgroundColor)).toBe(hijau);
    const sekarang = page.getByRole("list", { name: "Langkah" }).locator('[aria-current="step"]');
    const peringatan = await sekarang.locator("span").first().evaluate((el) => getComputedStyle(el).color);
    await expect(sekarang.getByText("Sekarang", { exact: true })).toHaveCSS("color", peringatan);
    if (process.env.P153_BUKTI) {
      await page.getByRole("list", { name: "Langkah" }).screenshot({
        path: process.env.P153_BUKTI + "/stepper-" + page.viewportSize()!.width + ".png", animations: "disabled" });
    }
    await kirim.click();
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    await expect(page.getByText("Teman Uji 02", { exact: true })).toBeVisible();
    expect(sql(`select count(*) from hrd.absen_kejadian where pelaku_id='${uji.crew}' and subjek_id='${uji.crew}-2' and jenis='pulang'
      and perlu_dicek and lokasi='gps_gagal' and sebab_cepat='Izin'`)).toBe("1");
  } finally { await context.close(); }
});

test("P46 · pengelola tidak dapat membuka kamera dari rute Crew", async ({ browser }, info) => {
  const context = await browser.newContext({ ...opsiContext(info), storageState: await storagePeran("manager") });
  try {
    const page = await context.newPage();
    await page.goto(alamat);
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    await page.goto("/central-kitchen/supplier/");
    await expect(page.getByRole("table", { name: "Supplier" })).toBeVisible();
    const utama = page.getByRole("main");
    await expect(utama.getByRole("heading", { name: "Supplier" })).toBeVisible();
    await expect(utama.getByRole("searchbox")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  } finally { await context.close(); }
});

test("P46 · alasan Sakit dan lokasi luar radius pada absen sendiri", async ({ browser }, info) => {
  const uji = await fixture(0, true);
  sql(`insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
    select gen_random_uuid(),'masuk',id,id,outlet_id,${hariWib},now()-interval '37 minutes',now(),false,'dalam_radius',
      'fixture-'||id,false from hrd.karyawan where id='${uji.crew}';`);
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page, { gpsLuar: true });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Absen pulang", exact: true }).click();
    await selfie(page, info);
    await expect(page.getByText("Di luar radius", { exact: true })).toBeVisible();
    await page.getByRole("radio", { name: "Sakit" }).click();
    await page.getByLabel(/Alasan:/).fill("Sedang di luar Outlet");
    await expect(page.getByLabel("Alasan izin")).toHaveCount(0);
    const kirim = page.getByRole("button", { name: "Kirim", exact: true });
    await expect(kirim).toBeEnabled();
    await bukti(page, info, "absen2");
    await kirim.click();
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}' and jenis='pulang'
      and perlu_dicek and lokasi='luar_radius' and sebab_cepat='Sakit' and alasan_cepat is null`)).toBe("1");
  } finally { await context.close(); }
});

test("P46 · RPC putus saat online, kirim ulang memakai jam tombol ditekan", async ({ browser }, info) => {
  const uji = await fixture();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto(alamat);
    await page.getByRole("button", { name: "Absen masuk", exact: true }).click();
    await selfie(page, info);
    await page.route("**/rpc/hrd_catat_absen", (route) => route.abort("connectionfailed"));
    const sebelumKirim = Date.now();
    await page.getByRole("button", { name: "Kirim", exact: true }).click();
    await expect(page.getByText("Absen tertunda sampai server menerima kiriman.")).toBeVisible();
    const setelahTertunda = Date.now();
    expect(await page.evaluate(() => navigator.onLine)).toBe(true);
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}'`)).toBe("0");

    await page.unroute("**/rpc/hrd_catat_absen");
    await page.getByRole("button", { name: "Coba kirim ulang" }).click();
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    const [waktu, diterima] = sql(`select extract(epoch from waktu)*1000, extract(epoch from diterima_pada)*1000
      from hrd.absen_kejadian where subjek_id='${uji.crew}' and offline and waktu_hp=waktu`).split("|").map(Number);
    expect(waktu).toBeGreaterThanOrEqual(sebelumKirim);
    expect(waktu).toBeLessThanOrEqual(setelahTertunda);
    expect(diterima).toBeGreaterThan(waktu);
  } finally { await context.close(); }
});

test("P46 · satu hari tanpa sinyal tetap bisa merekam masuk dan pulang", async ({ browser }, info) => {
  const uji = await fixture();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto(alamat);
    const masuk = page.getByRole("button", { name: "Absen masuk", exact: true });
    const pulang = page.getByRole("button", { name: "Absen pulang", exact: true });
    const kirim = page.getByRole("button", { name: "Kirim", exact: true });
    await expect(masuk).toBeEnabled();
    await context.setOffline(true);
    await masuk.click();
    await selfie(page, info);
    await kirim.click();
    await expect(page.getByText("Masuk tertunda", { exact: true })).toBeVisible();
    await expect(pulang).toBeEnabled();
    await bukti(page, info, "tinjau-masuk-tertunda", true);
    await pulang.click();
    await selfie(page, info);
    await kirim.click();
    await expect(page.getByText("Pulang tertunda", { exact: true })).toBeVisible();
    await expect(masuk.or(pulang)).toHaveCount(0);
    await bukti(page, info, "tinjau-pulang-tertunda", true);
    expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${uji.crew}'`)).toBe("0");

    await context.setOffline(false);
    await expect(page.getByText(/Absen pulang · kerja/)).toBeVisible();
    expect(sql(`select string_agg(jenis,',' order by waktu,diterima_pada) from hrd.absen_kejadian
      where subjek_id='${uji.crew}' and offline and waktu_hp=waktu`)).toBe("masuk,pulang");
  } finally { await context.close(); }
});

test("P46 · penolakan unggah satu foto tidak menahan kiriman berikutnya", async ({ browser }, info) => {
  const uji = await fixture(1);
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto(alamat);
    const masuk = page.getByRole("button", { name: "Absen masuk", exact: true });
    await expect(masuk).toBeEnabled();
    await context.setOffline(true);
    await masuk.click();
    await selfie(page, info, false, "selfie pertama luring");
    await page.getByRole("button", { name: "Kirim", exact: true }).click();
    await expect(page.getByText("Masuk tertunda", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Absenkan teman" }).click();
    await page.getByRole("button", { name: "Absen masuk Teman Uji 01" }).click();
    await selfie(page, info, false, "selfie kedua luring");
    await page.getByLabel("Alasan absenkan teman").fill("Kamera teman rusak");
    await page.getByRole("button", { name: "Kirim absen" }).click();
    await expect(page.getByRole("heading", { name: "Absen", exact: true })).toBeVisible();

    let unggahan = 0;
    await page.route("**/storage/v1/object/hrd-absensi/**", (route) => {
      if (route.request().method() !== "POST") return route.continue();
      if (++unggahan !== 1) return route.continue();
      return route.fulfill({ status: 403, json: { statusCode: "403", message: "Ditolak untuk tes" } });
    });
    await context.setOffline(false);
    await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    await expect(page.getByText("Teman Uji 01", { exact: true })).toBeVisible();
    await bukti(page, info, "tinjau-wakil-tercatat", true);
    expect(unggahan).toBe(2);
    await page.getByRole("link", { name: "Kembali ke Absen" }).click();
    await expect(page.getByText("Absen masuk gagal. Selfie belum bisa diunggah.")).toBeVisible();
    expect(sql(`select subjek_id from hrd.absen_kejadian where pelaku_id='${uji.crew}'`)).toBe(uji.crew + "-1");
  } finally { await context.close(); }
});

test("P46 · ambil ulang dari foto diam dan ringkasan mencoba GPS yang gagal", async ({ browser }, info) => {
  const uji = await fixture();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page, { gpsGagalAwal: 2 });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Absen masuk", exact: true }).click();
    const kamera = page.getByRole("dialog");
    await kamera.getByRole("button", { name: "Potret" }).click();
    await kamera.getByRole("button", { name: "Ambil ulang" }).click();
    await selfie(page, info);
    const alasan = page.getByRole("textbox", { name: "Alasan: lokasi tidak terbaca", exact: true });
    await expect(alasan).toBeVisible();
    const foto = page.getByRole("img", { name: "Selfie untuk absen" });
    const kartuFoto = foto.locator('xpath=ancestor::*[@data-slot="card"][1]');
    const kartuAlasan = alasan.locator('xpath=ancestor::*[@data-slot="card"][1]');
    const [kiri, kanan] = await Promise.all([kartuFoto.boundingBox(), kartuAlasan.boundingBox()]);
    if (page.viewportSize()!.width >= 1024) {
      expect(Math.abs(kiri!.y + kiri!.height - kanan!.y - kanan!.height)).toBeLessThanOrEqual(1);
    } else {
      expect(kanan!.y).toBeGreaterThanOrEqual(kiri!.y + kiri!.height);
    }
    const folderP76 = process.env.P76_GAMBAR;
    if (folderP76 && info.project.name.startsWith("chromium-")) {
      await mkdir(folderP76, { recursive: true });
      await page.screenshot({ path: folderP76 + "/absen-masuk-" + page.viewportSize()!.width + "-terang.png",
        animations: "disabled", fullPage: true });
    }

    await page.getByRole("button", { name: "Ambil ulang" }).click();
    await selfie(page, info);
    await expect(page.getByText("Dalam radius", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/Alasan:/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kirim", exact: true })).toBeEnabled();
  } finally { await context.close(); }
});


test("P104 · Owner mencatat masuk teman dari Beranda dan pulang dari rute lama", async ({ browser }, info) => {
  const uji = await fixture(1, false, "owner", "Owner Uji P104");
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
    values('${uji.crew}-luar','04','Kru Luar P104','Staff',true)`);
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto("/outlet/");
    await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
    await expect(page.getByRole("table", { name: "Pilih teman" })).toBeVisible();
    await expect(page.getByText("Kru Luar P104", { exact: true })).toHaveCount(0);
    for (const jenis of ["masuk", "pulang"]) {
      if (jenis === "pulang") await page.goto(alamat + "?pilih=teman");
      await page.getByRole("button", { name: "Absen " + jenis + " Teman Uji 01", exact: true }).click();
      await selfie(page, info);
      await page.getByRole("textbox", { name: "Alasan absenkan teman" }).fill("Perangkat teman sedang diperbaiki");
      await page.getByRole("button", { name: "Kirim absen", exact: true }).click();
      await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
    }
    expect(sql(`select string_agg(jenis,',' order by jenis) from hrd.absen_kejadian
      where subjek_id='${uji.crew}-1' and pelaku_id='${uji.crew}' and akun_pelaku='${uji.session.user.id}'
        and outlet_id='${uji.outlet}' and lokasi='dalam_radius'`)).toBe("masuk,pulang");
  } finally { await context.close(); }
});

async function antreanP104(page: Page) {
  return page.evaluate(() => new Promise<{ id: string; jenis: string; tahan_pulang?: { judul: string } }[]>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-absensi", 1);
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => {
      const db = buka.result;
      const baca = db.transaction("absensi").objectStore("absensi").getAll();
      baca.onerror = () => { db.close(); reject(baca.error); };
      baca.onsuccess = () => { db.close(); resolve(baca.result.map(({ id, jenis, tahan_pulang }) => ({ id, jenis, tahan_pulang }))); };
    };
  }));
}

for (const wakil of [false, true]) {
  test("P104 · antrean pulang " + (wakil ? "teman" : "sendiri") + " menunggu konfirmasi dan memakai ID yang sama", async ({ browser }, info) => {
    const uji = await fixture(wakil ? 2 : 0);
    const teman = wakil ? await fixture() : null;
    const subjek = wakil ? uji.crew + "-2" : uji.crew;
    const judul = "Pengumuman baru P104";
    const pengumuman = randomUUID();
    if (teman) sql(`update hrd.karyawan set akun_id=null where id='${teman.crew}';
      update hrd.karyawan set akun_id='${teman.session.user.id}' where id='${subjek}';`);
    const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
    try {
      const page = await context.newPage();
      await tiruanHP(page);
      await page.goto(alamat);
      if (wakil) {
        await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "Absen masuk", exact: true }).click();
        await selfie(page, info);
        await page.getByRole("button", { name: "Kirim", exact: true }).click();
        await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
        await page.goto(alamat);
      }
      const tombolPulang = page.getByRole("button", { name: wakil ? "Absen pulang Teman Uji 02" : "Absen pulang", exact: true });
      await expect(tombolPulang).toBeEnabled();
      await context.setOffline(true);
      sql(`insert into hrd.broadcast(id,judul,isi,target,wajib,batas,pengirim_peran)
        values('${pengumuman}','${judul}','Isi uji sintetis.','semua',true,${hariWib},'hrd');
        insert into hrd.broadcast_penerima(broadcast_id,karyawan_id) values('${pengumuman}','${subjek}');`);
      await tombolPulang.click();
      await selfie(page, info);
      if (wakil) await page.getByRole("textbox", { name: "Alasan absenkan teman" }).fill("Perangkat teman sedang diperbaiki");
      await page.getByRole("button", { name: wakil ? "Kirim absen" : "Kirim", exact: true }).click();
      await expect(page.getByText("Absen tertunda sampai server menerima kiriman.")).toBeVisible();
      const [kiriman] = await antreanP104(page);
      expect(kiriman.jenis).toBe("pulang");

      await context.setOffline(false);
      const pesan = page.getByRole("status").filter({ hasText: "Absen pulang tertahan" });
      await expect(pesan).toContainText(judul);
      await expect.poll(() => antreanP104(page)).toEqual([{ id: kiriman.id, jenis: "pulang", tahan_pulang: expect.objectContaining({ judul }) }]);
      expect(sql(`select count(*) from hrd.absen_kejadian where id='${kiriman.id}'`)).toBe("0");
      if (teman) {
        await expect(pesan).toContainText("Teman belum mengonfirmasi pengumuman wajib melalui akunnya.");
        await expect(pesan.getByRole("link")).toHaveCount(0);
        const pembaca = await browser.newContext({ ...opsiContext(info), storageState: teman.storageState });
        try {
          const halaman = await pembaca.newPage();
          await halaman.goto("/outlet/pengumuman/?id=" + pengumuman);
          await halaman.getByRole("button", { name: "Saya sudah membaca" }).click();
          await expect(halaman.getByText(/konfirmasi tercatat/)).toBeVisible();
        } finally { await pembaca.close(); }
      } else {
        const baca = pesan.getByRole("link", { name: "Buka pengumuman", exact: true });
        await expect(baca).toHaveAttribute("href", "/outlet/pengumuman/?id=" + pengumuman);
        await baca.click();
        await page.getByRole("button", { name: "Saya sudah membaca" }).click();
        await expect(page.getByText(/konfirmasi tercatat/)).toBeVisible();
        await page.goto(alamat);
      }
      const coba = page.getByRole("button", { name: "Coba kirim ulang", exact: true });
      if (await coba.isVisible()) await coba.click();
      await expect.poll(() => sql(`select count(*) from hrd.absen_kejadian
        where id='${kiriman.id}' and subjek_id='${subjek}' and jenis='pulang' and offline`)).toBe("1");
      await expect.poll(() => antreanP104(page)).toEqual([]);
      await page.reload();
      expect(sql(`select count(*) from hrd.absen_kejadian where subjek_id='${subjek}' and jenis='pulang'`)).toBe("1");
    } finally { await context.close(); }
  });
}

test("P167 · outlet Tutup tetap menampilkan dan menerima absen pulang", async ({ browser }, info) => {
  test.skip(info.project.name !== "chromium-360", "P167 membuat matriks tangkapan layar sendiri");
  for (const tema of ["light", "dark"] as const) {
    for (const lebar of [360, 1280] as const) {
      const uji = await fixture(2);
      sql(`update hrd.outlet set aktif=false, ditutup=true where id='${uji.outlet}';
        insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
        values(gen_random_uuid(),'masuk','${uji.crew}','${uji.session.user.id}','${uji.crew}','${uji.outlet}',${hariWib},now()-interval '37 minutes',now(),false,'dalam_radius','p167-browser-${randomUUID()}',false);`);
      const context = await browser.newContext({
        ...opsiContext(info), viewport: { width: lebar, height: 900 }, colorScheme: tema, storageState: uji.storageState,
      });
      try {
        const page = await context.newPage();
        await page.addInitScript((mode) => localStorage.setItem("ssn-theme", mode), tema);
        await tiruanHP(page);
        const pesan = "Outlet sudah ditutup. Kamu masih bisa absen pulang untuk shift ini.";
        await page.goto("/outlet/");
        await expect(page.getByRole("region", { name: "Jam kerja hari ini" }).getByText(pesan, { exact: true })).toBeVisible();
        await page.goto(alamat);
        await expect(page.getByText(pesan, { exact: true })).toBeVisible();
        await page.screenshot({
          path: `docs/modul/hrd/qa-screenshot/p167/ditutup-${lebar}-${tema === "light" ? "terang" : "gelap"}.png`,
          animations: "disabled",
        });

        await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
        await expect(page.getByRole("button", { name: "Absen pulang Teman Uji 02", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /Absen masuk/ })).toHaveCount(0);
        await page.getByRole("link", { name: "Kembali ke Absen" }).click();
        await page.getByRole("button", { name: "Absen pulang", exact: true }).click();
        await selfie(page, info);
        const aksesDitolak = page.waitForResponse((respon) =>
          respon.url().endsWith("/rpc/hrd_absen_hari") && respon.status() === 403);
        await page.getByRole("button", { name: "Kirim", exact: true }).click();
        await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
        await expect(page.getByText(/Absen pulang · kerja \d+ j \d+ m/)).toBeVisible();
        await page.screenshot({
          path: `docs/modul/hrd/qa-screenshot/p167/pulang-berhasil-${lebar}-${tema === "light" ? "terang" : "gelap"}.png`,
          animations: "disabled",
        });
        await aksesDitolak;
        await page.getByRole("link", { name: "Kembali ke Absen" }).click();
        await expect(page.getByText(pesan, { exact: true })).toHaveCount(0);
        await expect(page.getByText("Pulang tercatat", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Absen pulang", exact: true })).toHaveCount(0);
        const masukLagi = await context.request.post(
          process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/hrd_catat_absen",
          {
            headers: {
              apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
              Authorization: "Bearer " + uji.session.access_token,
              "Content-Type": "application/json",
            },
            data: { data: { id: randomUUID(), jenis: "masuk", subjek_id: uji.crew, offline: false } },
          },
        );
        expect((await masukLagi.json()).message).toBe("AKSES_DITOLAK");
      } finally {
        await context.close();
      }
    }
  }
});

test("P167 · antrean pengumuman tetap terlihat saat data Absen ditolak", async ({ browser }, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes antrean hanya dijalankan sekali");
  const uji = await fixture(2);
  const pengumuman = randomUUID();
  const kiriman = randomUUID();
  const context = await browser.newContext({ ...opsiContext(info), storageState: uji.storageState });
  try {
    const page = await context.newPage();
    await tiruanHP(page);
    await page.goto("/outlet/");
    await expect(page.getByRole("region", { name: "Jam kerja hari ini" })).toBeVisible();
    await page.evaluate(({ akun, id, subjek, idPengumuman }) => new Promise<void>((resolve, reject) => {
      const buka = indexedDB.open("ssn-antrean-absensi", 1);
      buka.onupgradeneeded = () => buka.result.createObjectStore("absensi", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
      buka.onerror = () => reject(buka.error);
      buka.onsuccess = () => {
        const tx = buka.result.transaction("absensi", "readwrite");
        tx.objectStore("absensi").put({ akun, id, jenis: "pulang", subjek_id: subjek, foto: new Uint8Array([1]).buffer,
          waktuHP: Date.now(), offline: true, gps: { lintang: 0, bujur: 0, akurasi: 5 }, alasan_lokasi: "",
          alasan_wakil: "", sebab_cepat: null, alasan_cepat: "", tahan_pulang: {
            pesan: "Konfirmasi pengumuman wajib sebelum absen pulang.", judul: "Pengumuman P167 antrean", idPengumuman,
          } });
        tx.oncomplete = () => { buka.result.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    }), { akun: uji.session.user.id, id: kiriman, subjek: uji.crew, idPengumuman: pengumuman });
    // Biarkan antrean uji tetap tersimpan saat aplikasi mencoba mengirim ulang.
    await page.route("**/rpc/hrd_catat_absen", (route) => route.abort("connectionfailed"));
    let tolakMuat = true;
    await page.route("**/rest/v1/rpc/hrd_absen_hari", (route) => {
      if (!tolakMuat) return route.continue();
      tolakMuat = false;
      return route.fulfill({
        status: 403, contentType: "application/json", body: JSON.stringify({ code: "42501", message: "Akses ditolak" }),
      });
    });
    await page.goto(alamat, { waitUntil: "commit" });
    await expect(page.getByText("Data absen belum bisa dibuka.", { exact: true })).toBeVisible();
    const antreSaatGalat = page.getByRole("status").filter({ hasText: "Absen pulang tertahan" });
    await expect(antreSaatGalat).toContainText("Pengumuman P167 antrean");
    await expect(antreSaatGalat.getByRole("link", { name: "Buka pengumuman", exact: true }))
      .toHaveAttribute("href", "/outlet/pengumuman/?id=" + pengumuman);
  } finally {
    await context.close();
  }
});
