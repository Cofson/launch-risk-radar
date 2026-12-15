// REQ-004: column order is part of the export contract.
const HEADER=['chain','mint','pool','first_seen','first_mc','first_alert_mc','peak_mc','multiple','outcome'];
// REQ-005: neutralize spreadsheet formulas in text values, then quote per RFC 4180.
export function csvField(value){
 if(value==null)return '';
 let text=String(value);
 if(typeof value==='string'&&/^[=+\-@]/.test(text))text="'"+text;
 return /[",\r\n]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
}
export function outcomesCsv(report){
 const rows=report.map(r=>[r.chain,r.mint,r.pool,r.firstSeen==null?null:new Date(r.firstSeen).toISOString(),r.first,r.firstAlert,r.peak,r.multiple,r.tier]);
 return [HEADER,...rows].map(row=>row.map(csvField).join(',')+'\r\n').join('');
}
