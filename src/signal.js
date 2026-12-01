export function signal(p, old, now=Date.now()) {
 if (!old || !p.created || now-p.created>3600000 || now<p.created || now-old.time>180000 || p.mc<5000 || p.mc>30000 || p.liq<3000 || old.liq<=0) return false;
 return p.change>=15 && p.liq>=old.liq*1.12;
}
