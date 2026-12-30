
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "hrd_riwayat_akses": {
                  Row: {
                    "aksi": string,"aktif_baru": boolean | null,"aktif_lama": boolean | null,"alamat_samar": string,"id": number,"pelaku_id": string | null,"peran_baru": Database["public"]['Enums']["peran"] | null,"peran_lama": Database["public"]['Enums']["peran"] | null,"peran_pelaku": Database["public"]['Enums']["peran"] | null,"transaksi": unknown,"undangan_id": string,"waktu": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aksi": string,"aktif_baru"?: boolean | null,"aktif_lama"?: boolean | null,"alamat_samar": string,"id"?: never,"pelaku_id"?: string | null,"peran_baru"?: Database["public"]['Enums']["peran"] | null,"peran_lama"?: Database["public"]['Enums']["peran"] | null,"peran_pelaku"?: Database["public"]['Enums']["peran"] | null,"transaksi"?: unknown,"undangan_id": string,"waktu"?: string
                  }
                  Update: {
                    "aksi"?: string,"aktif_baru"?: boolean | null,"aktif_lama"?: boolean | null,"alamat_samar"?: string,"id"?: never,"pelaku_id"?: string | null,"peran_baru"?: Database["public"]['Enums']["peran"] | null,"peran_lama"?: Database["public"]['Enums']["peran"] | null,"peran_pelaku"?: Database["public"]['Enums']["peran"] | null,"transaksi"?: unknown,"undangan_id"?: string,"waktu"?: string
                  }
                  Relationships: [

                  ]
                },"profil": {
                  Row: {
                    "id": string,"nama": string,"undangan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"nama": string,"undangan_id": string
                  }
                  Update: {
                    "id"?: string,"nama"?: string,"undangan_id"?: string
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
                    "harga_modal": number | null,"item_id": string,"jenis_item": "bahan"|"produk","kategori_id": string | null,"min_stok": number | null,"nama": string | null,"saldo": number,"satuan": string | null,"status_stok": string,"terakhir_opname": string | null,"jenis_produk": string | null,"produk_induk_id": string | null,"nama_varian": string | null
                  }
                  ComputedFields: never
                  Relationships: [

                  ]
                },"ck_faktur": {
                  Row: {
                    "alasan_void": string | null,"barang": string[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"nomor": string,"nomor_supplier": string | null,"po_id": string | null,"status": string,"sumber": string,"supplier_id": string | null,"tanggal": string,"total": number | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"nomor_supplier"?: string | null,"po_id"?: string | null,"status"?: string | null,"sumber"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"nomor_supplier"?: string | null,"po_id"?: string | null,"status"?: string | null,"sumber"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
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
                    "bahan_id": string,"catatan": string | null,"faktur_id": string,"harga_per_dasar": number | null,"harga_satuan": number | null,"id": string,"konversi": number,"po_baris_id": string | null,"qty_dasar": number | null,"qty_dipesan": number | null,"qty_diterima": number | null,"satuan": string,"subtotal": number | null,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"faktur_id"?: string | null,"harga_per_dasar"?: never,"harga_satuan"?: never,"id"?: string | null,"konversi"?: number | null,"po_baris_id"?: string | null,"qty_dasar"?: number | null,"qty_dipesan"?: number | null,"qty_diterima"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
                         }
                        Update: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"faktur_id"?: string | null,"harga_per_dasar"?: never,"harga_satuan"?: never,"id"?: string | null,"konversi"?: number | null,"po_baris_id"?: string | null,"qty_dasar"?: number | null,"qty_dipesan"?: number | null,"qty_diterima"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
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
                },"ck_kartu_stok": {
                  Row: {
                    "catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"dokumen_id": string,"item_id": string,"jenis_dokumen": string,"jenis_item": "bahan"|"produk","jenis_mutasi": string,"kolom_daftar": string,"perubahan": number,"posisi_id": string,"stok_setelah": number,"tanggal": string,"urutan_simpan": number,"nota_id": string | null,"nota_nomor": string | null,"nota_tanggal": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"dokumen_id"?: string | null,"item_id"?: string | null,"jenis_dokumen"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"jenis_mutasi"?: string | null,"kolom_daftar"?: string | null,"perubahan"?: number | null,"posisi_id"?: string | null,"stok_setelah"?: number | null,"tanggal"?: string | null,"urutan_simpan"?: number | null
                         }
                        Update: {
                           "catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"dokumen_id"?: string | null,"item_id"?: string | null,"jenis_dokumen"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"jenis_mutasi"?: string | null,"kolom_daftar"?: string | null,"perubahan"?: number | null,"posisi_id"?: string | null,"stok_setelah"?: number | null,"tanggal"?: string | null,"urutan_simpan"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "kartu_stok_jenis_item_item_id_fkey"
      columns: ["jenis_item","item_id"]
isOneToOne: false
      referencedRelation: "ck_daftar_stok"
      referencedColumns: ["jenis_item","item_id"]
    },{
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
                },"ck_produk": {
                  Row: {
                    "disimpan_sebagai_stok": boolean,"id": string,"jenis_produk": string | null,"kategori_id": string | null,"kemasan": string | null,"kode": string,"konversi_per_kemasan": number | null,"nama": string,"produk_induk_id": string | null,"satuan_hasil": string,"status": "aktif"|"nonaktif"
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
                    "alasan_void": string | null,"barang": string[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"nomor": string,"status": string,"supplier_id": string | null,"tanggal": string,"total": number | null,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"supplier_id"?: string | null,"tanggal"?: string | null,"total"?: never,"void_oleh"?: string | null,"void_pada"?: string | null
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
                    "bahan_id": string,"catatan": string | null,"harga_satuan": number | null,"id": string,"konversi": number,"po_id": string,"qty": number | null,"qty_dasar": number | null,"satuan": string,"subtotal": number | null,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"harga_satuan"?: never,"id"?: string | null,"konversi"?: number | null,"po_id"?: string | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
                         }
                        Update: {
                           "bahan_id"?: string | null,"catatan"?: string | null,"harga_satuan"?: never,"id"?: string | null,"konversi"?: number | null,"po_id"?: string | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"subtotal"?: never,"urutan"?: number | null
                         }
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
                    "catatan": string | null,"dokumen_id": string,"id": number,"jenis_dokumen": string,"oleh": string,"peran": Database["public"]['Enums']["peran"] | null,"status": string,"waktu": string
                  }
                  ComputedFields: never
                  Insert: {
                           "catatan"?: string | null,"dokumen_id"?: string | null,"id"?: number | null,"jenis_dokumen"?: string | null,"oleh"?: string | null,"peran"?: Database["public"]['Enums']["peran"] | null,"status"?: string | null,"waktu"?: string | null
                         }
                        Update: {
                           "catatan"?: string | null,"dokumen_id"?: string | null,"id"?: number | null,"jenis_dokumen"?: string | null,"oleh"?: string | null,"peran"?: Database["public"]['Enums']["peran"] | null,"status"?: string | null,"waktu"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_sisa_po": {
                  Row: {
                    "bahan_id": string,"dipesan": number | null,"po_baris_id": string,"po_id": string,"satuan": string,"sisa": number | null,"sudah_diterima": number | null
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
                    "alasan_void": string | null,"barang": (string | null)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"nomor": string,"status": string,"tanggal": string,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"tanggal"?: string | null,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"nomor"?: string | null,"status"?: string | null,"tanggal"?: string | null,"void_oleh"?: string | null,"void_pada"?: string | null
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
                    "alasan_void": string | null,"barang": (string | null)[] | null,"catatan": string | null,"dibuat_oleh": string,"dibuat_pada": string,"diubah_oleh": string | null,"diubah_pada": string | null,"id": string,"log_rujukan_id": string | null,"log_rujukan_nomor": string | null,"nomor": string,"pernah_ditolak": boolean,"otomatis_qc": boolean,"otomatis_sistem": boolean,"status": string,"tanggal": string,"void_oleh": string | null,"void_pada": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"log_rujukan_id"?: string | null,"log_rujukan_nomor"?: never,"nomor"?: string | null,"otomatis_qc"?: boolean | null,"otomatis_sistem"?: boolean | null,"status"?: string | null,"tanggal"?: string | null,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Update: {
                           "alasan_void"?: string | null,"barang"?: never,"catatan"?: string | null,"dibuat_oleh"?: string | null,"dibuat_pada"?: string | null,"diubah_oleh"?: string | null,"diubah_pada"?: string | null,"id"?: string | null,"log_rujukan_id"?: string | null,"log_rujukan_nomor"?: never,"nomor"?: string | null,"otomatis_qc"?: boolean | null,"otomatis_sistem"?: boolean | null,"status"?: string | null,"tanggal"?: string | null,"void_oleh"?: string | null,"void_pada"?: string | null
                         }
                        Relationships: [

                  ]
                },"ck_stok_terbuang_baris": {
                  Row: {
                    "alasan": string | null,"catatan": string | null,"id": string,"item_id": string,"jenis_item": "bahan"|"produk","konversi": number,"qty": number | null,"qty_dasar": number | null,"satuan": string,"terbuang_id": string,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                           "alasan"?: string | null,"catatan"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"terbuang_id"?: string | null,"urutan"?: number | null
                         }
                        Update: {
                           "alasan"?: string | null,"catatan"?: string | null,"id"?: string | null,"item_id"?: string | null,"jenis_item"?: "bahan"|"produk" | null,"konversi"?: number | null,"qty"?: number | null,"qty_dasar"?: number | null,"satuan"?: string | null,"terbuang_id"?: string | null,"urutan"?: number | null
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
                    "alamat": string | null,"dihapus_pada": string | null,"id": string,"keterangan": string | null,"kota": string | null,"nama": string,"status": "aktif"|"nonaktif","telepon": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "alamat"?: string | null,"dihapus_pada"?: string | null,"id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null
                         }
                        Update: {
                           "alamat"?: string | null,"dihapus_pada"?: string | null,"id"?: string | null,"keterangan"?: string | null,"kota"?: string | null,"nama"?: string | null,"status"?: "aktif"|"nonaktif" | null,"telepon"?: string | null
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
"ck_beranda":
{ Args: { "data"?: Json }; Returns: Json
                           },
"ck_hapus_bahan":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_hapus_supplier":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_impor_awal":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_pratinjau_telat_input":
{ Args: { "data": Json }; Returns: {
              "jumlah_barang": number,"tanggal_opname": string | null
            }[]
                           },
"ck_rekap_stok":
{ Args: { "akhir": string,"mulai": string }; Returns: {
              "awal": number,"item_id": string,"jenis_item": string,"keluar": number,"masuk": number,"saldo_akhir": number,"selisih_hitung": number,"selisih_opname": number,"telat_input": number,"faktur": number,"hasil_produksi": number,"terbuang": number,"pakai_produksi": number,"terjual": number
            }[]
                           },
"ck_izin_kirim_po":
{ Args: { "data": Json }; Returns: undefined
                           },
"ck_opname_hari_ini":
{ Args: { "p_tanggal"?: string }; Returns: Json
                           },
"ck_putuskan_terbuang":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_bahan":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_faktur":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_opname":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_po":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_simpan_supplier":
{ Args: { "data": Json }; Returns: string
                           },
"ck_simpan_terbuang":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_ubah_jadwal_opname_produk":
{ Args: { "p_jadwal": Json,"p_produk_id": string }; Returns: undefined
                           },
"ck_void_faktur":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_opname":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_po":
{ Args: { "data": Json }; Returns: Json
                           },
"ck_void_terbuang":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_abaikan_omzet_jadwal":
{ Args: { "p_abaikan": boolean,"p_tanggal": string }; Returns: undefined
                           },
"hrd_atur_dokumen":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_atur_rute":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_baca_bulan_jadwal":
{ Args: { "p_bulan": string }; Returns: Json
                           },
"hrd_baca_pemberitahuan":
{ Args: { "id": string }; Returns: undefined
                           },
"hrd_baca_jam_kerja_jadwal":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_baca_pengaturan_jadwal":
{ Args: { "p_tanggal"?: string }; Returns: Json
                           },
"hrd_baca_tarif_gaji":
{ Args: { "periode"?: string }; Returns: Json
                           },
"hrd_boleh_ajukan_kompensasi":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"hrd_boleh_baca_foto_logistik":
{ Args: { "data": string }; Returns: boolean
                           },
"hrd_boleh_baca_foto_maintenance":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_daftar_maintenance":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_detail_maintenance":
{ Args: { "id": string }; Returns: Json
                           },
"hrd_final_maintenance":
{ Args: { "bulan": string }; Returns: Json
                           },
"hrd_impor_omzet_jadwal":
{ Args: { "data": Json }; Returns: number
                           },
"hrd_jadwal_crew":
{ Args: { "p_outlet"?: string }; Returns: Json
                           },
"hrd_jadwal_lintas":
{ Args: { "p_mulai": string,"p_outlet": string }; Returns: Json
                           },
"hrd_jadwal_pengelola":
{ Args: { "p_outlet"?: string,"p_tanggal"?: string }; Returns: Json
                           },
"hrd_jadwal_riwayat":
{ Args: { "p_outlet": string,"p_versi"?: number }; Returns: Json
                           },
"hrd_jadwal_simpan":
{ Args: { "data": Json }; Returns: number
                           },
"hrd_lapor_kerusakan":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_simpan_jam_kerja_jadwal":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_simpan_pengaturan_jadwal":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_ubah_maintenance":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_ubah_tanggal_merah_jadwal":
{ Args: { "p_keterangan"?: string,"p_tanggal": string }; Returns: undefined
                           },
"hrd_verifikasi_maintenance":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_broadcast_sasaran":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_absen_hari":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_berkah_baca":
{ Args: { "p_bulan"?: string }; Returns: Json
                           },
"hrd_berkah_catat_review":
{ Args: { "p_id": number,"p_status": string }; Returns: undefined
                           },
"hrd_berkah_putus_alpa":
{ Args: { "p_alasan": string,"p_bulan": string,"p_karyawan": string,"p_tanggal": string,"p_tindakan": string }; Returns: undefined
                           },
"hrd_berkah_siapkan":
{ Args: { "p_bulan": string }; Returns: undefined
                           },
"hrd_berkah_simpan":
{ Args: { "p_bulan": string,"p_jumat1": number,"p_jumat2"?: number,"p_nominal": number,"p_outlet": Json,"p_revisi": number }; Returns: undefined
                           },
"hrd_berkah_simpan_kuota":
{ Args: { "p_bulan": string,"p_jumlah_voucher": number,"p_nominal": number,"p_outlet": Json,"p_revisi": number }; Returns: undefined
                           },
"hrd_boleh_baca_foto_absen":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_baca_shift_freelance":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_boleh_baca_foto_freelance":
{ Args: { "jalur": string }; Returns: boolean
                           },
"hrd_catat_freelance":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_isi_pulang_freelance":
{ Args: { "p_alasan": string,"p_pulang": string,"p_shift": string }; Returns: undefined
                           },
"hrd_putus_shift_freelance":
{ Args: { "p_catatan": string,"p_setuju": boolean,"p_shift": string }; Returns: undefined
                           },
"hrd_freelance_siap_bayar":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_cari_freelance":
{ Args: Record<PropertyKey, never>; Returns: Json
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
"hrd_daftar_dokumen":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_daftar_freelance":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_detail_checkpoint":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_detail_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_foto_logistik_kedaluwarsa":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"hrd_jadwalkan_ulang_ambil":
{ Args: { "data": Json }; Returns: undefined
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
"hrd_jam_kerja_efektif":
{ Args: { "outlet_id": string,"tanggal"?: string }; Returns: Json
                           },
"hrd_laporan_checkpoint":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_percobaan_ambil":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_serah_ambil":
{ Args: { "data": Json }; Returns: string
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
"hrd_p57_baca":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_p57_bayar_freelance":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p57_bayar_gaji":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p57_bayar_voucher":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p57_boleh_bukti":
{ Args: { "p_berkas": string }; Returns: boolean
                           },
"hrd_p57_ganti_bukti":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_p57_ganti_bukti_kompensasi":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_p57_kompensasi":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_p57_salin_rekening":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p57_tanda_gaji":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p57_ulang_gaji":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_p58_bayar_tf2":
{ Args: { "data": Json; "p_isi": Json }; Returns: string
                           },
"hrd_p58_revisi":
{ Args: { "p_bulan": string; "p_isi": Json; "p_tanda": string }; Returns: Json
                           },
"hrd_p58_riwayat":
{ Args: { "p_bulan": string; "p_karyawan": string }; Returns: Json
                           },
"hrd_p58_slip_saya":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_p58_sumber_revisi":
{ Args: { "p_bulan": string }; Returns: Json
                           },
"hrd_p58_wa":
{ Args: { "p_bulan": string; "p_karyawan": string }; Returns: Json
                           },
"hrd_p58_wa_tersedia":
{ Args: { "p_bulan": string }; Returns: Json
                           },
"hrd_panduan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_p86_jadwal_batal":
{ Args: { "p_alasan": string; "p_outlet": string; "p_revisi": number; "p_versi": number }; Returns: undefined
                           },
"hrd_p86_beranda":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_p48_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_p48_foto":
{ Args: { "p_akhir": string,"p_awal": string }; Returns: Json
                           },
"hrd_p48_putus_foto":
{ Args: { "p_alasan"?: string,"p_items": Json,"p_putusan": string }; Returns: number
                           },
"hrd_p48_putus_hari":
{ Args: { "p_alasan"?: string,"p_items": Json,"p_putusan": string }; Returns: number
                           },
"hrd_p48_rekap":
{ Args: { "p_bulan": string,"p_karyawan"?: string,"p_outlet"?: string }; Returns: Json
                           },
"hrd_p54_foto_kedaluwarsa":
{ Args: Record<PropertyKey, never>; Returns: {
              "bucket": string,"jalur": string
            }[]
                           },
"hrd_p54_sumber":
{ Args: { "p_aktor": string,"p_bulan": string }; Returns: Json
                           },
"hrd_p54_tutup":
{ Args: { "p_aktor": string,"p_bulan": string,"p_snapshot": Json,"p_tanda": string }; Returns: string
                           },
"hrd_p55_baca":
{ Args: { "p_bulan": string }; Returns: Json
                           },
"hrd_p55_simpan":
{ Args: { "p_bulan": string,"p_pembagian"?: Json,"p_perubahan": Json }; Returns: Json
                           },
"hrd_pemberitahuan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"hrd_pengambilan_faktur":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_pengambilan_po":
{ Args: { "data"?: Json }; Returns: Json
                           },
"hrd_pengingat_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_periksa_pengajuan":
{ Args: { "data": Json }; Returns: string
                           },
"hrd_perlu_pengganti":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_putuskan_checkpoint":
{ Args: { "data": Json }; Returns: number
                           },
"hrd_ringkasan_onboarding":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_riwayat_absen":
{ Args: { "bulan"?: string }; Returns: Json
                           },
"hrd_simpan_rute":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_simpan_tarif_gaji":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_spk_karyawan":
{ Args: { "data": Json }; Returns: Json
                           },
"hrd_tandai_tidak_perlu_pengganti":
{ Args: { "data": Json }; Returns: undefined
                           },
"hrd_terakhir_masuk":
{ Args: Record<PropertyKey, never>; Returns: {
              "alamat_samar": string,"karyawan_id": string,"peran": Database["public"]['Enums']["peran"],"terakhir_masuk": string,"undangan_id": string
            }[]
                           },
"hrd_team_outlet":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"outlet_daftar_opname":
{ Args: { "data"?: Json }; Returns: Json
}
"outlet_detail_opname":
{ Args: { "data": Json }; Returns: Json
}
"outlet_opsi_opname":
{ Args: { "data": Json }; Returns: Json
}
"outlet_jadwal_opname":
{ Args: { "data"?: Json }; Returns: Json
}
"outlet_simpan_opname":
{ Args: { "data": Json }; Returns: Json
}
"outlet_hapus_opname":
{ Args: { "data": Json }; Returns: undefined
}
"outlet_void_opname":
{ Args: { "data": Json }; Returns: undefined
}
"outlet_opsi_terbuang":
{ Args: { "data": Json }; Returns: Json
}
"outlet_daftar_terbuang":
{ Args: { "data"?: Json }; Returns: Json
}
"outlet_detail_terbuang":
{ Args: { "data": Json }; Returns: Json
}
"outlet_simpan_terbuang":
{ Args: { "data": Json }; Returns: Json
}
"outlet_aksi_terbuang":
{ Args: { "data": Json }; Returns: Json
}
"outlet_daftar_po":
{ Args: { "data": Json }; Returns: Json
}
"outlet_opsi_po":
{ Args: { "data": Json }; Returns: Json
}
"outlet_detail_po":
{ Args: { "data": Json }; Returns: Json
}
"outlet_simpan_po":
{ Args: { "data": Json }; Returns: Json
}
"outlet_hapus_po":
{ Args: { "data": Json }; Returns: undefined
}
"outlet_void_po":
{ Args: { "data": Json }; Returns: undefined
}
"outlet_pengambilan_po":
{ Args: { "data": Json }; Returns: Json
}
"outlet_izin_kirim_po":
{ Args: { "data": Json }; Returns: string
}
"outlet_daftar_supplier":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"outlet_hapus_supplier":
{ Args: { "data": Json }; Returns: undefined
                           },
"outlet_rincian_metode_supplier":
{ Args: { "data": Json }; Returns: Json
                           },
"outlet_simpan_supplier":
{ Args: { "data": Json }; Returns: string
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
            "peran": "owner"|"manager"|"hrd"|"logistik"|"inventory"|"purchasing"|"finance"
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
            "peran": ["owner", "manager", "hrd", "logistik", "inventory", "purchasing", "finance"]
          }
        }
} as const
