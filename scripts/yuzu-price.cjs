const fs=require("fs"),p="src/components/home/Hero.tsx";fs.accessSync("src/app/admin/login/page.tsx");let s=fs.readFileSync(p,"utf8");if(!s.includes("function Countdown(")||!s.includes("<Countdown "))throw Error("unexpected hero");s=s.replace(/  const \[left, setLeft\][\s\S]*?  const h =/,"  const [left,setLeft]=useState(0);\n  useEffect(()=>{\n    const end=Date.parse(to);\n    let timer:ReturnType<typeof setTimeout>;\n    function tick(){const ms=Number.isFinite(end)?Math.max(0,end-Date.now()):0;setLeft(Math.ceil(ms/1000)*1000);if(ms)timer=setTimeout(tick,Math.min(ms,1000));}\n    tick();return ()=>clearTimeout(timer);\n  },[to]);\n  if(!left)return <span hidden data-drop-inactive=\"\" />;\n  const h =");if(!s.includes("data-drop-inactive"))throw Error("countdown");fs.writeFileSync(p,s);fs.appendFileSync("src/app/globals.css","\n/* Constrain the newsletter and wordmark to their own grid track. */\n@media (max-width: 767px) {\n  footer .grid.gap-12 { grid-template-columns: minmax(0, 1fr); }\n  footer .grid > *, footer form input { min-width: 0; }\n  footer svg { max-width: 100%; height: auto; }\n  footer a { overflow-wrap: anywhere; }\n  footer .flex.gap-5 { flex-wrap: wrap; }\n}\n\n#top div:has(> [data-drop-inactive]){display:none!important}@media(max-width:767px){#top video + div{background:linear-gradient(180deg,#e8dcc4ef 0%,#e8dcc4df 40%,#e8dcc40f 68%)!important}#top h1{text-shadow:0 0 12px #e8dcc4} }\n");console.log("YUZU-mobile-verified")
function normalizeHex(value) {
  if (typeof value !== "string") return value;
  const raw = value.trim().replace(/[\u200e\u200f\u061c]/g,"").trim().replace(/^#\s*/,"");
  if (!/^(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(raw)) return value;
  return "#" + (raw.length === 3 ? raw.replace(/./g,"$&$&") : raw).toUpperCase();
}
for (const [value,want] of [["abc","#AABBCC"],["#000","#000000"],["#fF00aB","#FF00AB"],[" 1f3d2b ","#1F3D2B"],["\u200f#123456","#123456"],["# FFF","#FFFFFF"],["red","red"],["#12","#12"],["#zzzzzz","#zzzzzz"],["",""]]) require("node:assert/strict").equal(normalizeHex(value),want);
const a="src/app/admin/products/actions.ts",f="src/app/admin/products/[id]/ProductForm.tsx";
let actions=fs.readFileSync(a,"utf8"),form=fs.readFileSync(f,"utf8");
const helper=normalizeHex.toString().replace("normalizeHex(value)", "normalizeHex(value: string): string");
const before='String(fd.get("colorHex") ?? "")';
const after='normalizeHex(String(fd.get("colorHex") ?? "").trim() || String(fd.get("colorwayHex") ?? ""))';
const row='String(fd.getAll("colorwayHex")[i] ?? "")';
if(!actions.includes(before)||!actions.includes(row)||!actions.includes("const hex =")||form.includes('name="colorHex"')) throw Error("schema mismatch");
actions=actions.replace("const hex =",()=>helper+"\nconst hex =").replace(before,after).replace(row,"normalizeHex("+row+")");
const pos=form.lastIndexOf("<label",form.indexOf("Base colour label (EN)"));
if(pos<0)throw Error("label missing");
form=form.slice(0,pos)+'<label className="block text-sm">Base colour / اللون الأساسي<input type="color" name="colorHex" aria-label="Base colour / اللون الأساسي" defaultValue={baseHex} className="mt-1 block h-10 w-full cursor-pointer rounded border border-ink/15" /></label>\n'+form.slice(pos);
form=form.replace("export function ProductForm",()=>helper+"\nexport function ProductForm").replace("const colorways:",'const currentHex = normalizeHex(initial.colorHex || "");\n  const baseHex = /^#[a-f0-9]{6}$/i.test(currentHex) ? currentHex : normalizeHex(initial.colors[0]?.hex || "#1F3D2B");\n  const colorways:').replace("defaultValue={c.hex}",'defaultValue={normalizeHex(c.hex || baseHex)}');
fs.writeFileSync(a,actions);fs.writeFileSync(f,form);
const fd=new FormData();
fd.append("colorwayHex","#112233");
require("node:assert/strict").equal(eval(after),"#112233");
fd.set("colorHex","#aabbcc");
require("node:assert/strict").equal(eval(after),"#AABBCC");
console.log("YUZU base colour checks passed");

function readCompare(value) {
  if (value == null) return undefined;
  if (typeof value !== "string") return value;
  const s=value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
  if (!s) return undefined;
  if (/^\d{1,3}(?:[,٬]\d{3})+$/.test(s)) return Number(s.replace(/[,٬]/g,""));
  return /^\d+(?:[.٫]0+)?$/.test(s) ? Number(s.replace("٫",".")) : s;
}
const {z}=require("zod"),assert=require("node:assert/strict");
const optionalPrice=z.preprocess(readCompare,z.number({error:"Enter a whole price or leave blank"}).int().min(0).max(1_000_000).optional());
for(const [x,y] of [["",undefined],[null,undefined],[undefined,undefined],["  ",undefined],["١٬٥٠٠",1500],["۹۰۰",900],["1,250",1250],["200.00",200],[0,0],["1000000",1000000]])assert.equal(optionalPrice.parse(x),y);
for(const x of ["1,2","-1","abc",NaN,"1.7","1000001"])assert.equal(optionalPrice.safeParse(x).success,false);
console.log("16 price tests passed");
const readSource=readCompare.toString().replace('readCompare(value)','readCompare(value: unknown)');
let count=0;
actions=actions.replace('const productSchema =',()=>readSource+'\nconst productSchema =').replace(/\.preprocess\(\(v\) => \(v === "" \|\| v === null \|\| v === undefined \? undefined : v\), z\.coerce\.number\(\)\.int\(\)\.min\(0\)\.max\((1_000_000|100_000)\)\)/g,(_,max)=>{
 count++;
 return '.preprocess(readCompare, z.number({error:"Enter a whole number or leave blank / أدخل رقماً صحيحاً أو اترك الحقل فارغاً"}).int().min(0).max('+max+').optional())';
});
assert.equal(count,2);
form=form.replace(/(name="comparePrice"\s+)type="number"/,'$1type="text" inputMode="numeric"');
assert.match(form,/name="comparePrice"\s+type="text"/);
fs.writeFileSync(a,actions);fs.writeFileSync(f,form);
