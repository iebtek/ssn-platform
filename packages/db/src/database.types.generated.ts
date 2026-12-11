
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "profil": {
                  Row: {
                    "alamat_pendaftar": string | null,"id": string,"nama": string,"undangan_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alamat_pendaftar"?: string | null,"id": string,"nama": string,"undangan_id"?: string | null
                  }
                  Update: {
                    "alamat_pendaftar"?: string | null,"id"?: string,"nama"?: string,"undangan_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profil_undangan_id_fkey"
      columns: ["undangan_id"]
isOneToOne: true
      referencedRelation: "undangan"
      referencedColumns: ["id"]
    }
                  ]
                },"undangan": {
                  Row: {
                    "aktif": boolean,"alamat": string,"dibuat_pada": string,"diundang_oleh": string | null,"id": string,"peran": Database["public"]['Enums']["peran"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"alamat": string,"dibuat_pada"?: string,"diundang_oleh"?: string | null,"id"?: string,"peran": Database["public"]['Enums']["peran"]
                  }
                  Update: {
                    "aktif"?: boolean,"alamat"?: string,"dibuat_pada"?: string,"diundang_oleh"?: string | null,"id"?: string,"peran"?: Database["public"]['Enums']["peran"]
                  }
                  Relationships: [

                  ]
                }
          }
          Views: {
            "ck_bahan": {
                  Row: {
                    "bisa_dijual": boolean,"dihapus_pada": string | null,"frekuensi_opname": Json | null,"harga_modal_awal": number | null,"id": string,"kategori_id": string | null,"kode": string,"min_stok": number,"monitor": boolean,"nama": string,"sku": string,"status": "aktif"|"nonaktif"
                  }
                  ComputedFields: never
                  Insert: {
                           "bisa_dijual"?: boolean | null,"dihapus_pada"?: string | null,"frekuensi_opname"?: Json | null,"harga_modal_awal"?: never,"id"?: string | null,"kategori_id"?: string | null,"kode"?: string | null,"min_stok"?: number | null,"monitor"?: boolean | null,"nama"?: string | null,"sku"?: string | null,"status"?: "aktif"|"nonaktif" | null
                         }
                        Update: {
                           "bisa_dijual"?: boolean | null,"dihapus_pada"?: string | null,"frekuensi_opname"?: Json | null,"harga_modal_awal"?: never,"id"?: string | null,"kategori_id"?: string | null,"kode"?: string | null,"min_stok"?: number | null,"monitor"?: boolean | null,"nama"?: string | null,"sku"?: string | null,"status"?: "aktif"|"nonaktif" | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "bahan_kategori_id_fkey"
      columns: ["kategori_id"]
isOneToOne: false
      referencedRelation: "ck_kategori"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_bahan_satuan": {
                  Row: {
                    "bahan_id": string,"harga_beli": number | null,"id": string,"konversi_ke_dasar": number,"satuan": string,"sku": string | null,"status": "aktif"|"nonaktif","urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "bahan_id"?: string | null,"harga_beli"?: never,"id"?: string | null,"konversi_ke_dasar"?: number | null,"satuan"?: string | null,"sku"?: string | null,"status"?: "aktif"|"nonaktif" | null,"urutan"?: number | null
                         }
                        Update: {
                           "bahan_id"?: string | null,"harga_beli"?: never,"id"?: string | null,"konversi_ke_dasar"?: number | null,"satuan"?: string | null,"sku"?: string | null,"status"?: "aktif"|"nonaktif" | null,"urutan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "bahan_satuan_bahan_id_fkey"
      columns: ["bahan_id"]
isOneToOne: false
      referencedRelation: "ck_bahan"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_daftar_stok": {
                  Row: {
                    "harga_modal": number | null,"isi_per_varian": number | null,"item_id": string | null,"jenis_item": "bahan"|"produk" | null,"jenis_produk": string | null,"kategori_id": string | null,"min_stok": number | null,"nama": string | null,"nama_varian": string | null,"produk_induk_id": string | null,"saldo": number | null,"satuan": string | null,"status_stok": string | null,"terakhir_opname": string | null
                  }
                  ComputedFields: never
                  Relationships: [

                  ]
                },"ck_faktur": {
                  Row: {
                    "alasan_bayar": string | null,"alasan_tanpa_nota": string | null,"alasan_void": string | null,"barang": (string)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"foto_nota": (string)[],"id": string,"jatuh_tempo": string | null,"nomor": string,"nomor_supplier": string | null,"nota_lama": boolean,"peran_pembuat": Database["public"]['Enums']["peran"] | null,"po_id": string | null,"ringkasan_cek": string | null,"sedang_baca_nota": boolean | null,"selisih_cek": number | null,"status": string,"status_bayar": string | null,"sumber": string,"supplier_id": string | null,"tanggal": string,"total": number | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_bayar"?: string | null,"alasan_tanpa_nota"?: string | null,"alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"foto_nota"?: (string)[] | null,"id"?: string | null,"jatuh_tempo"?: string | null,"nomor"?: string | null,"nomor_supplier"?: string | null,"nota_lama"?: boolean | null,"peran_pembuat"?: Database["public"]['Enums']["peran"] | null,"po_id"?: string | null,"ringkasan_cek"?: never,"sedang_baca_nota"?: never,"selisih_cek"?: never,"status"?: string | null,"status_bayar"?: string | null,"sumber"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_bayar"?: string | null,"alasan_tanpa_nota"?: string | null,"alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"foto_nota"?: (string)[] | null,"id"?: string | null,"jatuh_tempo"?: string | null,"nomor"?: string | null,"nomor_supplier"?: string | null,"nota_lama"?: boolean | null,"peran_pembuat"?: Database["public"]['Enums']["peran"] | null,"po_id"?: string | null,"ringkasan_cek"?: never,"sedang_baca_nota"?: never,"selisih_cek"?: never,"status"?: string | null,"status_bayar"?: string | null,"sumber"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "faktur_po_id_fkey"
      columns: ["po_id"]
isOneToOne: false
      referencedRelation: "ck_purchase_order"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faktur_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "ck_supplier"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_faktur_baris": {
                  Row: {
                    "bahan_id": string,"catatan": string | null,"faktur_id": string,"harga_per_dasar": number | null,"harga_satuan": number | null,"id": string,"isi_sebenarnya": number | null,"konversi": number,"po_baris_id": string | null,"qty_dasar": number | null,"qty_dipesan": number | null,"qty_diterima": number | null,"satuan": string,"subtotal": number | null,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"faktur_id"?: string | null,"harga_per_dasar"?: never,"harga_satuan"?: never,"id"?: string | null,"isi_sebenarnya"?: number | null,"konversi"?: number | null,"po_baris_id"?: string | null,"qty_dasar"?: number | null,"qty_dipesan"?: number | null,"qty_diterima"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
                         }
                        Update: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"faktur_id"?: string | null,"harga_per_dasar"?: never,"harga_satuan"?: never,"id"?: string | null,"isi_sebenarnya"?: number | null,"konversi"?: number | null,"po_baris_id"?: string | null,"qty_dasar"?: number | null,"qty_dipesan"?: number | null,"qty_diterima"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "faktur_baris_bahan_id_fkey"
      columns: ["bahan_id"]
isOneToOne: false
      referencedRelation: "ck_bahan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faktur_baris_faktur_id_fkey"
      columns: ["faktur_id"]
isOneToOne: false
      referencedRelation: "ck_faktur"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faktur_baris_po_baris_id_fkey"
      columns: ["po_baris_id"]
isOneToOne: false
      referencedRelation: "ck_purchase_order_baris"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faktur_baris_po_baris_id_fkey"
      columns: ["po_baris_id"]
isOneToOne: false
      referencedRelation: "ck_sisa_po"
      referencedColumns: ["po_baris_id"]
    }
                  ]
                },"ck_harga_produk": {
                  Row: {
                    "diubah_oleh": string | null,"diubah_pada": string | null,"harga_jual": number | null,"harga_modal": number | null,"item_id": string | null,"jenis_item": "bahan"|"produk" | null,"jumlah_kelompok": number | null,"kategori": string | null,"kategori_id": string | null,"kelompok_id": string | null,"kelompok_nama": string | null,"margin": number | null,"margin_persen": number | null,"nama": string | null,"nama_varian": string | null,"satuan": string | null,"sku": string | null,"stok_ck": number | null
                  }
                  ComputedFields: never
                  Relationships: [

                  ]
                },"ck_kartu_stok": {
                  Row: {
                    "catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"dokumen_id": string,"item_id": string,"jenis_dokumen": string,"jenis_item": "bahan"|"produk","jenis_mutasi": string,"kolom_daftar": string,"nota_id": string | null,"nota_nomor": string | null,"nota_tanggal": string | null,"perubahan": number,"posisi_id": string,"stok_setelah": number,"tanggal": string,"urutan_simpan": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "kartu_stok_jenis_item_item_id_fkey"
      columns: ["jenis_item","item_id"]
isOneToOne: false
      referencedRelation: "ck_stok_saldo"
      referencedColumns: ["jenis_item","item_id"]
    }
                  ]
                },"ck_kategori": {
                  Row: {
                    "id": string,"jenis": "bahan"|"produk","nama": string
                  }
                  ComputedFields: never
                  Insert: {
                           "id"?: string | null,"jenis"?: "bahan"|"produk" | null,"nama"?: string | null
                         }
                        Update: {
                           "id"?: string | null,"jenis"?: "bahan"|"produk" | null,"nama"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_pembeli": {
                  Row: {
                    "alamat": string | null,"id": string,"keterangan": string | null,"kota": string | null,"nama": string,"status": "aktif"|"nonaktif","telepon": string
                  }
                  ComputedFields: never
                  Insert: {
                           "alamat"?: string | null,"id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null
                         }
                        Update: {
                           "alamat"?: string | null,"id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_penjualan": {
                  Row: {
                    "alasan_void": string | null,"barang": (string)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"final_oleh": string | null,"final_pada": string | null,"id": string,"nomor": string,"pembeli_id": string,"pembeli_nama": string | null,"pembeli_telepon": string | null,"peran_pembuat": Database["public"]['Enums']["peran"] | null,"status": string,"tanggal": string,"total": number,"total_barang": number | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "penjualan_pembeli_id_fkey"
      columns: ["pembeli_id"]
isOneToOne: false
      referencedRelation: "ck_pembeli"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_penjualan_baris": {
                  Row: {
                    "harga": number | null,"harga_diubah": boolean,"harga_diubah_oleh": string | null,"harga_jual_master": number | null,"item_id": string,"jenis_item": "bahan"|"produk","konversi": number,"nama_barang": string,"penjualan_id": string,"qty": number | null,"qty_dasar": number | null,"satuan": string,"subtotal": number,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "harga"?: number | null,"harga_diubah"?: boolean | null,"harga_diubah_oleh"?: string | null,"harga_jual_master"?: number | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"nama_barang"?: string | null,"penjualan_id"?: string | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"subtotal"?: number | null,"urutan"?: number | null
                         }
                        Update: {
                           "harga"?: number | null,"harga_diubah"?: boolean | null,"harga_diubah_oleh"?: string | null,"harga_jual_master"?: number | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"nama_barang"?: string | null,"penjualan_id"?: string | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"subtotal"?: number | null,"urutan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "penjualan_baris_penjualan_id_fkey"
      columns: ["penjualan_id"]
isOneToOne: false
      referencedRelation: "ck_kartu_stok"
      referencedColumns: ["nota_id"]
    },{
      foreignKeyName: "penjualan_baris_penjualan_id_fkey"
      columns: ["penjualan_id"]
isOneToOne: false
      referencedRelation: "ck_penjualan"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_produk": {
                  Row: {
                    "disimpan_sebagai_stok": boolean,"id": string,"jenis_produk": string,"kategori_id": string | null,"kemasan": string | null,"kode": string,"konversi_per_kemasan": number | null,"nama": string,"produk_induk_id": string | null,"satuan_hasil": string,"status": "aktif"|"nonaktif"
                  }
                  ComputedFields: never
                  Insert: {
                           "disimpan_sebagai_stok"?: boolean | null,"id"?: string | null,"jenis_produk"?: string | null,"kategori_id"?: string | null,"kemasan"?: string | null,"kode"?: string | null,"konversi_per_kemasan"?: number | null,"nama"?: string | null,"produk_induk_id"?: string | null,"satuan_hasil"?: string | null,"status"?: "aktif"|"nonaktif" | null
                         }
                        Update: {
                           "disimpan_sebagai_stok"?: boolean | null,"id"?: string | null,"jenis_produk"?: string | null,"kategori_id"?: string | null,"kemasan"?: string | null,"kode"?: string | null,"konversi_per_kemasan"?: number | null,"nama"?: string | null,"produk_induk_id"?: string | null,"satuan_hasil"?: string | null,"status"?: "aktif"|"nonaktif" | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "produk_kategori_id_fkey"
      columns: ["kategori_id"]
isOneToOne: false
      referencedRelation: "ck_kategori"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produk_produk_induk_id_fkey"
      columns: ["produk_induk_id"]
isOneToOne: false
      referencedRelation: "ck_produk"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_purchase_order": {
                  Row: {
                    "alasan_void": string | null,"barang": (string)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"nomor": string,"peran_pembuat": Database["public"]['Enums']["peran"] | null,"status": string,"supplier_id": string | null,"tanggal": string,"total": number | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"peran_pembuat"?: Database["public"]['Enums']["peran"] | null,"status"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"peran_pembuat"?: Database["public"]['Enums']["peran"] | null,"status"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "purchase_order_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "ck_supplier"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_purchase_order_baris": {
                  Row: {
                    "bahan_aktif": boolean | null,"bahan_id": string,"catatan": string | null,"harga_satuan": number | null,"id": string,"konversi": number,"nama_bahan": string,"po_id": string,"qty": number | null,"qty_dasar": number | null,"satuan": string,"subtotal": number | null,"urutan": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "purchase_order_baris_bahan_id_fkey"
      columns: ["bahan_id"]
isOneToOne: false
      referencedRelation: "ck_bahan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_order_baris_po_id_fkey"
      columns: ["po_id"]
isOneToOne: false
      referencedRelation: "ck_purchase_order"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_riwayat_harga_bahan": {
                  Row: {
                    "bahan_id": string,"faktur_id": string,"harga_faktur_per_dasar": number | null,"harga_modal_sebelum": number | null,"harga_modal_sesudah": number | null,"id": number,"persen_naik": number | null,"selisih": number | null,"tanggal": string,"void": boolean
                  }
                  ComputedFields: never
                  Insert: {
                           "bahan_id"?: string | null,"faktur_id"?: string | null,"harga_faktur_per_dasar"?: never,"harga_modal_sebelum"?: never,"harga_modal_sesudah"?: never,"id"?: number | null,"persen_naik"?: never,"selisih"?: never,"tanggal"?: string | null,"void"?: boolean | null
                         }
                        Update: {
                           "bahan_id"?: string | null,"faktur_id"?: string | null,"harga_faktur_per_dasar"?: never,"harga_modal_sebelum"?: never,"harga_modal_sesudah"?: never,"id"?: number | null,"persen_naik"?: never,"selisih"?: never,"tanggal"?: string | null,"void"?: boolean | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "riwayat_harga_bahan_bahan_id_fkey"
      columns: ["bahan_id"]
isOneToOne: false
      referencedRelation: "ck_bahan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "riwayat_harga_bahan_faktur_id_fkey"
      columns: ["faktur_id"]
isOneToOne: false
      referencedRelation: "ck_faktur"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_riwayat_status": {
                  Row: {
                    "catatan": string | null,"dokumen_id": string,"id": number,"jenis_dokumen": string,"oleh": string,"status": string,"waktu": string
                  }
                  ComputedFields: never
                  Insert: {
                           "catatan"?: string | null,"dokumen_id"?: string | null,"id"?: number | null,"jenis_dokumen"?: string | null,"oleh"?: string | null,"status"?: string | null,"waktu"?: string | null
                         }
                        Update: {
                           "catatan"?: string | null,"dokumen_id"?: string | null,"id"?: number | null,"jenis_dokumen"?: string | null,"oleh"?: string | null,"status"?: string | null,"waktu"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_sisa_po": {
                  Row: {
                    "bahan_id": string,"dipesan": number | null,"dipesan_dasar": number | null,"diterima_dasar": number | null,"po_baris_id": string,"po_id": string,"satuan": string,"satuan_dasar": string | null,"sisa": number | null,"sudah_diterima": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "purchase_order_baris_bahan_id_fkey"
      columns: ["bahan_id"]
isOneToOne: false
      referencedRelation: "ck_bahan"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_order_baris_po_id_fkey"
      columns: ["po_id"]
isOneToOne: false
      referencedRelation: "ck_purchase_order"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_stok_opname": {
                  Row: {
                    "alasan_void": string | null,"barang": (string)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"nomor": string,"status": string,"tanggal": string,"varian": (string)[] | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"tanggal"?: string | null,"varian"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"tanggal"?: string | null,"varian"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_stok_opname_baris": {
                  Row: {
                    "catatan": string | null,"id": string,"item_id": string,"jenis_item": "bahan"|"produk","opname_id": string,"rincian_satuan": NonNullable<Json>,"selisih": number | null,"stok_fisik": number | null,"stok_sistem": number | null,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "catatan"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"opname_id"?: string | null,"rincian_satuan"?: Json | null,"selisih"?: number | null,"stok_fisik"?: number | null,"stok_sistem"?: number | null,"urutan"?: number | null
                         }
                        Update: {
                           "catatan"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"opname_id"?: string | null,"rincian_satuan"?: Json | null,"selisih"?: number | null,"stok_fisik"?: number | null,"stok_sistem"?: number | null,"urutan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "stok_opname_baris_opname_id_fkey"
      columns: ["opname_id"]
isOneToOne: false
      referencedRelation: "ck_stok_opname"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_stok_saldo": {
                  Row: {
                    "diperbarui_pada": string | null,"harga_modal": number | null,"item_id": string,"jenis_item": "bahan"|"produk","saldo": number,"status_stok": string,"terakhir_opname": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "diperbarui_pada"?: string | null,"harga_modal"?: never,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"saldo"?: number | null,"status_stok"?: string | null,"terakhir_opname"?: string | null
                         }
                        Update: {
                           "diperbarui_pada"?: string | null,"harga_modal"?: never,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"saldo"?: number | null,"status_stok"?: string | null,"terakhir_opname"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_stok_terbuang": {
                  Row: {
                    "alasan_void": string | null,"barang": (string)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"log_rujukan_id": string | null,"log_rujukan_nomor": string | null,"nomor": string,"otomatis_qc": boolean,"otomatis_sistem": boolean,"status": string,"tanggal": string,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Relationships: [

                  ]
                },"ck_stok_terbuang_baris": {
                  Row: {
                    "alasan": string | null,"catatan": string | null,"foto_path": string | null,"id": string,"item_id": string,"jenis_item": "bahan"|"produk","konversi": number,"qty": number | null,"qty_dasar": number | null,"satuan": string,"terbuang_id": string,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan"?: string | null,"catatan"?: string | null,"foto_path"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"terbuang_id"?: string | null,"urutan"?: number | null
                         }
                        Update: {
                           "alasan"?: string | null,"catatan"?: string | null,"foto_path"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"terbuang_id"?: string | null,"urutan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "stok_terbuang_baris_terbuang_id_fkey"
      columns: ["terbuang_id"]
isOneToOne: false
      referencedRelation: "ck_stok_terbuang"
      referencedColumns: ["id"]
    }
                  ]
                },"ck_supplier": {
                  Row: {
                    "ada_metode_bayar": boolean | null,"alamat": string | null,"dihapus_pada": string | null,"id": string,"kategori_wallet": string,"kategori_wallet_id": string | null,"keterangan": string | null,"kota": string | null,"nama": string,"status": "aktif"|"nonaktif","telepon": string | null,"termin_hari": number
                  }
                  ComputedFields: never
                  Insert: {
                           "ada_metode_bayar"?: never,"alamat"?: string | null,"dihapus_pada"?: string | null,"id"?: string | null,"kategori_wallet"?: string | null,"kategori_wallet_id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null,"termin_hari"?: number | null
                         }
                        Update: {
                           "ada_metode_bayar"?: never,"alamat"?: string | null,"dihapus_pada"?: string | null,"id"?: string | null,"kategori_wallet"?: string | null,"kategori_wallet_id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null,"termin_hari"?: number | null
                         }
                        Relationships: [

                  ]
                }
          }
          Functions: {
            "boleh_buka_ck":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"boleh_lihat_harga":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ck_acuan_baru":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_acuan_packing":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_acuan_produksi":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_aktifkan_resep":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_atur_satuan_kemasan":
{ Args: { "data": Json }; Returns: string
                           },
"ck_barang_luar_po":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_beranda":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_boleh_menulis":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ck_buang_draf_resep":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_daftar_satuan_kemasan":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_data_produksi":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_final_penjualan":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_hapus_acuan_packing":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_bahan":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_faktur_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_hapus_opname_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_hapus_pembeli":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_penjualan_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_hapus_po_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_hapus_produk":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_supplier":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_terbuang_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_impor_awal":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_impor_resep_draf":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_izin_kirim_po":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_kategori_daftar":
{ Args: { "jenis": string }; Returns: {
              "dipakai": number,"id": string,"nama": string
            }[]
                           },
"ck_kategori_hapus":
{ Args: { "id": string }; Returns: undefined
                           },
"ck_kategori_tambah":
{ Args: { "jenis": string,"nama": string }; Returns: string
                           },
"ck_kategori_ubah":
{ Args: { "id": string,"nama": string }; Returns: undefined
                           },
"ck_log_produksi":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_nonaktifkan_produk":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_opname_hari_ini":
{ Args: { "p_tanggal"?: string }; Returns: Json
                           },
"ck_periksa_nama_impor":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_po_belum_difaktur":
{ Args: { "p_tanggal"?: string }; Returns: Json
                           },
"ck_pratinjau_telat_input":
{ Args: { "data": Json }; Returns: {
              "jumlah_barang": number,"tanggal_opname": string
            }[]
                           },
"ck_progres_baca_nota":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_putuskan_barang_luar_po":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_putuskan_harga_nota":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_rekap_stok":
{ Args: { "akhir": string,"mulai": string }; Returns: {
              "awal": number,"faktur": number,"hasil_produksi": number,"item_id": string,"jenis_item": string,"keluar": number,"masuk": number,"packing_keluar": number,"packing_masuk": number,"pakai_produksi": number,"saldo_akhir": number,"selisih_hitung": number,"selisih_opname": number,"telat_input": number,"terbuang": number,"terjual": number
            }[]
                           },
"ck_rencana":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_rincian_cek_nota":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_rincian_metode_supplier":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_selesaikan_log":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_acuan_packing":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_bahan":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_draf_resep":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_faktur":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_log_masak":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_opname":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_packing":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_pembeli":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_penjualan":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_po":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_rencana":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_supplier":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_terbuang":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_tambah_barang_luar_po":
{ Args: { "data": Json }; Returns: string
                           },
"ck_tambah_satuan_nota":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_ubah_harga_jual":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_ubah_jadwal_opname_produk":
{ Args: { "p_jadwal": Json,"p_produk_id": string }; Returns: undefined
                           },
"ck_void_faktur":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_log":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_opname":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_penjualan":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_po":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_rencana":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_terbuang":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_bayar_faktur":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_boleh_baca_bukti":
{ Args: { "jalur": string }; Returns: boolean
                           },
"fin_boleh_bayar":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"fin_boleh_hapus_bukti":
{ Args: { "jalur": string }; Returns: boolean
                           },
"fin_coba_lagi_wallet":
{ Args: { "data": Json }; Returns: undefined
                           },
"fin_daftar_kategori_wallet":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_info_bayar":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_kategori_wallet_pengaturan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_laporan_pembayaran":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_pengaturan_wallet":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_pilihan_bayar":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_pilihan_kategori_wallet":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_ringkasan_wallet":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"fin_simpan_kategori_wallet":
{ Args: { "data": Json }; Returns: undefined
                           },
"fin_simpan_pengaturan_wallet":
{ Args: { "data": Json }; Returns: undefined
                           },
"fin_wallet_ambil":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_wallet_kuota":
{ Args: { "data": Json }; Returns: boolean
                           },
"fin_wallet_p44_ambil":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_wallet_p44_pilihan":
{ Args: { "data": Json }; Returns: Json
                           },
"fin_wallet_p44_selesai":
{ Args: { "data": Json }; Returns: undefined
                           },
"fin_wallet_p44_tindakan":
{ Args: { "data": Json }; Returns: number
                           },
"fin_wallet_selesai":
{ Args: { "data": Json }; Returns: undefined
                           },
"foto_qc_terpakai":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_absen_hari":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_ajukan_data":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_akses_karyawan":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_atur_dokumen":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_atur_rute":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_baca_broadcast":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_baca_gambar_dokumen":
{ Args: { "berkas": string }; Returns: boolean
                           },
"hrd_baca_lampiran_broadcast":
{ Args: { "berkas": string }; Returns: boolean
                           },
"hrd_baca_pemberitahuan":
{ Args: { "id": string }; Returns: undefined
                           },
"hrd_boleh_ajukan_kompensasi":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"hrd_boleh_baca_foto_absen":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_boleh_baca_foto_logistik":
{ Args: { "data": string }; Returns: boolean
                           },
"hrd_boleh_baca_foto_maintenance":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_broadcast_sasaran":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_buka_foto_ktp":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_buka_rahasia":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_catat_absen":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_catat_checkpoint":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_centang_onboarding":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_checkpoint_hari":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_daftar_ambil":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_daftar_broadcast":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_daftar_dokumen":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_daftar_karyawan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_daftar_maintenance":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_daftar_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_data_diri":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_detail_karyawan":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_detail_maintenance":
{ Args: { "id": string }; Returns: Json
                           },
"hrd_detail_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_detail_pengajuan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_final_maintenance":
{ Args: { "bulan": string }; Returns: Json
                           },
"hrd_foto_logistik_kedaluwarsa":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"hrd_foto_maintenance_kedaluwarsa":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"hrd_foto_pengajuan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_ganti_peran_karyawan":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_gmail_pendaftar":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hrd_impor_karyawan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_jadwalkan_ulang_ambil":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_jam_kerja_efektif":
{ Args: { "outlet_id": string,"tanggal"?: string }; Returns: Json
                           },
"hrd_kirim_broadcast":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_konfirmasi_ambil":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_konfirmasi_panduan":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_koreksi_ambil":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_koreksi_checkpoint":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_lapor_ambil":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_lapor_kerusakan":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_laporan_checkpoint":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_lihat_dokumen":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_ajukan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_boleh_foto":
{ Args: { "berkas": string,"unggah": boolean }; Returns: boolean
                           },
"hrd_m2_daftar":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_konteks":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_penerima":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_putuskan":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_m2_transfer":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_m2_wallet_ambil":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_wallet_pengaturan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_wallet_selesai":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_m2_wallet_simpan":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_m2_wallet_status":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_m2_wallet_ulang":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_menu_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_mulai_pembaruan_lama":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"hrd_nama_pendaftar":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_onboarding_saya":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_outlet":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_panduan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_pemberitahuan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_pengambilan_faktur":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_pengingat_broadcast":
{ Args: { "data": Json }; Returns: number
                           },
"hrd_pengingat_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_pengumuman":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_periksa_pengajuan":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_perlu_pengganti":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_pratinjau_spk":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_putuskan_checkpoint":
{ Args: { "data": Json }; Returns: number
                           },
"hrd_ringkasan_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_simpan_rute":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_simpan_sinkron_dokumen":
{ Args: { "data": Json }; Returns: boolean
                           },
"hrd_simpan_sumber_dokumen":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_spk_karyawan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_spk_saya":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_status_pendaftar":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"hrd_status_pengajuan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_sumber_dokumen":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_tandai_tidak_perlu_pengganti":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_tandatangani_spk":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_team_outlet":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"hrd_ubah_karyawan":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_ubah_maintenance":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_verifikasi_maintenance":
{ Args: { "data": Json }; Returns: undefined
                           },
"nota_mulai":
{ Args: { "data": Json }; Returns: Json
                           },
"nota_selesai":
{ Args: { "data": Json }; Returns: boolean
                           },
"peran_saya":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["peran"]
                           },
"periksa_token":
{ Args: { "event": Json }; Returns: Json
                           },
"periksa_undangan_baru":
{ Args: { "event": Json }; Returns: Json
                           }
          }
          Enums: {
            "peran": "owner"|"manager"|"hrd"|"logistik"|"inventory"|"purchasing"|"crew"|"finance"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "peran": ["owner", "manager", "hrd", "logistik", "inventory", "purchasing", "crew", "finance"]
          }
        }
} as const
