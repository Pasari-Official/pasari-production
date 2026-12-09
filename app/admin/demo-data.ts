// Demo/mock data used ONLY when InsForge is not configured (development). Never used in production.
import type { AdminData, AdminApproval } from "@/lib/admin-types";

const approvals = [{id:"APR-0261",title:"Penyesuaian harga beras premium",scope:"12 SKU · Semua segmen",owner:"Pricing Manager",date:"08 Des 2026 · 09:12",risk:"Margin turun 1,2%",status:"Menunggu"},{id:"APR-0260",title:"Harga kontrak Dapur Nusantara",scope:"8 SKU · HORECA Gold",owner:"Sales Manager",date:"08 Des 2026 · 08:45",risk:"Diskon 7,5%",status:"Menunggu"},{id:"APR-0259",title:"Diskon volume minyak goreng",scope:"3 SKU · Grosir",owner:"Admin Pricing",date:"07 Des 2026 · 16:20",risk:"Diskon bertingkat",status:"Menunggu"}] as Omit<AdminApproval, "ownerId" | "kind" | "version">[];

export const demoData: AdminData = {
  products: [
{sku:"PAS-BRS-001",name:"Beras Premium Setra Ramos",cat:"Beras & Sembako",unit:"5 kg / pack",cost:66500,retail:74500,wholesale:71500,stock:284,status:"Aktif"},
{sku:"PAS-MNY-002",name:"Minyak Goreng Tropical",cat:"Minyak & Lemak",unit:"2 L / pouch",cost:31500,retail:35900,wholesale:34200,stock:96,status:"Aktif"},
{sku:"PAS-GUL-003",name:"Gula Pasir Kristal Putih",cat:"Beras & Sembako",unit:"1 kg / pack",cost:15800,retail:17900,wholesale:16900,stock:42,status:"Stok rendah"},
{sku:"PAS-TLR-004",name:"Telur Ayam Negeri",cat:"Telur & Dairy",unit:"1 kg",cost:26500,retail:29900,wholesale:28400,stock:18,status:"Stok kritis"},
{sku:"PAS-TEP-005",name:"Tepung Terigu Serbaguna",cat:"Bahan Kue",unit:"1 kg / pack",cost:11200,retail:12900,wholesale:12100,stock:163,status:"Aktif"},
{sku:"PAS-AIR-006",name:"Air Mineral 600 ml",cat:"Minuman",unit:"Dus / 24 botol",cost:38500,retail:43900,wholesale:41500,stock:8,status:"Stok kritis"}],
  customers: [
{name:"Dapur Nusantara Group",code:"B2B-00081",type:"HORECA",group:"HORECA Gold",orders:42,receivable:18500000,status:"Terverifikasi"},
{name:"Koperasi Sejahtera Bersama",code:"B2B-00080",type:"Institusi",group:"Corporate",orders:18,receivable:7250000,status:"Terverifikasi"},
{name:"Toko Berkah Jaya",code:"B2B-00079",type:"Grosir",group:"Wholesale A",orders:27,receivable:3100000,status:"Terverifikasi"},
{name:"Catering Ibu Rina",code:"B2B-00078",type:"HORECA",group:"HORECA Silver",orders:9,receivable:950000,status:"Menunggu"},
{name:"CV Pangan Makmur",code:"B2B-00077",type:"Institusi",group:"Corporate",orders:31,receivable:12800000,status:"Terverifikasi"}],
  orders: [
{id:"PSR-2026-1208-084",customer:"Dapur Nusantara Group",channel:"B2B · HORECA",date:"08 Des 2026, 09:42",total:4850000,status:"Perlu diproses",pay:"Termin 14 hari"},
{id:"PSR-2026-1208-083",customer:"Nadia Putri",channel:"B2C · Online",date:"08 Des 2026, 09:18",total:286500,status:"Menunggu pembayaran",pay:"QRIS"},
{id:"PSR-2026-1208-082",customer:"Toko Berkah Jaya",channel:"B2B · Grosir",date:"08 Des 2026, 08:56",total:7250000,status:"Diproses",pay:"Transfer bank"},
{id:"PSR-2026-1208-081",customer:"Rizky Firmansyah",channel:"B2C · Online",date:"08 Des 2026, 08:31",total:174000,status:"Dalam pengiriman",pay:"COD"},
{id:"PSR-2026-1207-224",customer:"Koperasi Sejahtera Bersama",channel:"B2B · Corporate",date:"07 Des 2026, 16:20",total:12850000,status:"Selesai",pay:"Termin 30 hari"}],
  publishedPrices: { "PAS-BRS-001": 74500, "PAS-MNY-002": 35900, "PAS-GUL-003": 17900, "PAS-TLR-004": 29900 },
  contractPrices: { "Dapur Nusantara Group|PAS-BRS-001": 69000, "Dapur Nusantara Group|PAS-MNY-002": 33000 },
  priceRules: [{name:"Wholesale A",segment:"Grosir / Reseller",basis:"Harga dasar - 4%",priority:20,period:"01–31 Des 2026",status:"Aktif"},{name:"HORECA Gold",segment:"HORECA",basis:"Harga dasar - 6%",priority:30,period:"01–31 Des 2026",status:"Aktif"},{name:"Corporate Contract",segment:"Institusi / Corporate",basis:"Harga kontrak",priority:50,period:"Sesuai kontrak",status:"Aktif"}],
  volumeRules: [{sku:"PAS-BRS-001",product:"Beras Premium Setra Ramos",tiers:"10–24 pack: 2% · 25–49: 3,5% · ≥50: 5%",segment:"Grosir / HORECA",status:"Aktif"},{sku:"PAS-MNY-002",product:"Minyak Goreng Tropical",tiers:"5–9 dus: 1,5% · ≥10 dus: 3%",segment:"Semua B2B",status:"Aktif"}],
  approvals: approvals.map((a) => ({ ...a, ownerId: "demo", kind: "daily_price", version: 1 })),
};
