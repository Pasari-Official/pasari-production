export type PricingCustomer = { name:string; type:string; group:string };
export type PricingProduct = { sku:string; name:string; cost:number; retail:number; wholesale:number };
export type PricingRule = { name:string; segment:string; basis:string; priority:number; status:string; validFrom?:string; validTo?:string };
export type VolumeRule = { sku:string; tiers:string; segment:string; status:string };
export type PriceResult = { unitPrice:number; listPrice:number; source:string; groupDiscount:number; volumeDiscount:number; margin:number; warnings:string[] };

const segmentMatches=(ruleSegment:string, customer:PricingCustomer)=>{
 const s=ruleSegment.toLowerCase(); const t=customer.type.toLowerCase();
 return s.includes('semua') || s.includes(t) || (t.includes('horeca') && s.includes('horeca')) || (t.includes('grosir') && s.includes('grosir')) || (t.includes('institusi') && (s.includes('institusi')||s.includes('corporate')));
};
const active=(status:string)=>status.toLowerCase()==='aktif';
function volumeRate(text:string,qty:number){
 const matches=[...text.matchAll(/(\d+)\s*[–-]\s*(\d+)\s*(?:pack|dus|kg|unit)?\s*:\s*([\d.,]+)\s*%|≥\s*(\d+)\s*(?:pack|dus|kg|unit)?\s*:\s*([\d.,]+)\s*%/gi)];
 let best=0;
 for(const m of matches){ if(m[1]&&qty>=Number(m[1])&&qty<=Number(m[2])) best=Math.max(best,Number(m[3].replace(',','.'))); else if(m[4]&&qty>=Number(m[4])) best=Math.max(best,Number(m[5].replace(',','.'))); }
 return best;
}
export function resolveB2BPrice(args:{product:PricingProduct;customer:PricingCustomer;qty:number;publishedPrice?:number;rules:PricingRule[];volumeRules:VolumeRule[];contractPrices?:Record<string,number>;date?:string}):PriceResult{
 const {product,customer,qty,rules,volumeRules,contractPrices={}}=args;
 const warnings:string[]=[]; const date=args.date||new Date().toISOString().slice(0,10);
 const base=args.publishedPrice??product.wholesale;
 const contract=contractPrices[`${customer.name}|${product.sku}`];
 const group=rules.filter(r=>active(r.status)&&segmentMatches(r.segment,customer)&&(!r.validFrom||r.validFrom<=date)&&(!r.validTo||r.validTo>=date)).sort((a,b)=>b.priority-a.priority)[0];
 let listPrice=base,source='Harga grosir dasar';
 if(typeof contract==='number'){listPrice=contract;source='Harga kontrak pelanggan';}
 else if(group){ const basis=group.basis.toLowerCase(); const pct=Number(group.basis.match(/[\d.,]+/)?.[0]?.replace(',','.')||0); if(basis.includes('harga dasar -')){listPrice=Math.round(base*(1-pct/100));source=`Price group · ${group.name}`;} else if(basis.includes('harga kontrak')){source=`Price group · ${group.name} (harga default; kontrak spesifik tidak tersedia)`;} }
 const volume=volumeRules.filter(r=>active(r.status)&&(r.sku===product.sku||r.sku==='*')&&segmentMatches(r.segment,customer)).map(r=>volumeRate(r.tiers,qty)).reduce((a,b)=>Math.max(a,b),0);
 const unitPrice=Math.round(listPrice*(1-volume/100));
 const margin=unitPrice>0?(unitPrice-product.cost)/unitPrice*100:0;
 if(margin<8)warnings.push('Margin di bawah batas minimum 8%');
 if(qty<=0)warnings.push('Kuantitas harus lebih dari nol');
 return {unitPrice,listPrice,source,groupDiscount:contract?0:(group?Math.max(0,(base-listPrice)/base*100):0),volumeDiscount:volume,margin,warnings};
}
