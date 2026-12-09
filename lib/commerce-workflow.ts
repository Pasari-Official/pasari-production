export type CommercialLine = { sku:string; name:string; qty:number; unitPrice:number; priceSource:string; cost?:number };
export type PriceSnapshot = { customer:string; customerType:string; priceBookVersion:string; pricedAt:string; lines:CommercialLine[]; subtotal:number; currency:'IDR' };
export type Quote = { id:string; status:'Draft'|'Issued'|'Accepted'|'Rejected'|'Expired'; validUntil:string; snapshot:PriceSnapshot };
export type SalesOrder = { id:string; status:'Confirmed'|'Processing'|'Cancelled'; confirmedAt:string; quoteId:string; snapshot:PriceSnapshot };
export type CommercialInvoice = { id:string; status:'Issued'|'Paid'|'Void'; orderId:string; issuedAt:string; dueAt:string; snapshot:PriceSnapshot };

export function createPriceSnapshot(input:{customer:string;customerType:string;priceBookVersion:string;pricedAt:string;lines:CommercialLine[]}):PriceSnapshot {
  if (!input.customer.trim()) throw new Error('Pelanggan wajib dipilih');
  if (!input.lines.length) throw new Error('Keranjang kosong');
  const lines=input.lines.map(line=>{
    if (!line.sku || !line.name) throw new Error('SKU dan nama produk wajib diisi');
    if (!Number.isInteger(line.qty) || line.qty<=0) throw new Error(`Kuantitas ${line.sku} harus bilangan bulat lebih dari nol`);
    if (!Number.isFinite(line.unitPrice) || line.unitPrice<=0) throw new Error(`Harga ${line.sku} tidak valid`);
    return {...line};
  });
  return {customer:input.customer,customerType:input.customerType,priceBookVersion:input.priceBookVersion,pricedAt:input.pricedAt,lines,subtotal:lines.reduce((sum,line)=>sum+line.qty*line.unitPrice,0),currency:'IDR'};
}
export function issueQuote(id:string,snapshot:PriceSnapshot,validUntil:string):Quote {
  if (!id.trim()) throw new Error('Nomor quotation wajib diisi');
  if (validUntil < snapshot.pricedAt.slice(0,10)) throw new Error('Masa berlaku quotation tidak boleh sebelum tanggal penerbitan');
  return {id,status:'Issued',validUntil,snapshot:structuredClone(snapshot)};
}
export function acceptQuote(quote:Quote,orderId:string,acceptedAt:string):SalesOrder {
  if (quote.status!=='Issued') throw new Error('Hanya quotation berstatus Issued yang dapat dikonfirmasi');
  if (acceptedAt.slice(0,10)>quote.validUntil) throw new Error('Quotation sudah kedaluwarsa');
  if (!orderId.trim()) throw new Error('Nomor order wajib diisi');
  return {id:orderId,status:'Confirmed',confirmedAt:acceptedAt,quoteId:quote.id,snapshot:structuredClone(quote.snapshot)};
}
export function issueInvoice(order:SalesOrder,invoiceId:string,issuedAt:string,dueAt:string):CommercialInvoice {
  if (order.status!=='Confirmed' && order.status!=='Processing') throw new Error('Invoice hanya dapat dibuat dari order terkonfirmasi');
  if (!invoiceId.trim()) throw new Error('Nomor invoice wajib diisi');
  if (dueAt<issuedAt.slice(0,10)) throw new Error('Tanggal jatuh tempo tidak boleh sebelum tanggal invoice');
  return {id:invoiceId,status:'Issued',orderId:order.id,issuedAt,dueAt,snapshot:structuredClone(order.snapshot)};
}

export type PriceApprovalBatch = { approvalId:string; submittedAt:string; values:Record<string,number> };
export function createPriceApprovalBatch(approvalId:string,values:Record<string,number>,costs:Record<string,number>,submittedAt:string):PriceApprovalBatch {
  if (!approvalId.trim()) throw new Error('ID approval wajib diisi');
  const entries=Object.entries(values);
  if (!entries.length) throw new Error('Batch harga kosong');
  for (const [sku,price] of entries) {
    if (!Number.isFinite(price)||price<=0) throw new Error(`Harga ${sku} tidak valid`);
    if (typeof costs[sku]==='number'&&price<costs[sku]) throw new Error(`Harga ${sku} berada di bawah harga modal`);
  }
  return {approvalId,submittedAt,values:{...values}};
}
export function publishApprovedPriceBatch(current:Record<string,number>,batch:PriceApprovalBatch):Record<string,number> {
  return {...current,...batch.values};
}
