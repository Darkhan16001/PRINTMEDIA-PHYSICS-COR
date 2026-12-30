const fs=require("fs"),path=require("path"),os=require("os"),http=require("http"),vm=require("vm"),crypto=require("crypto"),cp=require("child_process");
const root=process.cwd(), errors=[], warnings=[], stats={};
const digest="37d9ca52021a75eae24d214eb3400627ae93033a8948692b5eb76afbb7ae5493";
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const fail=s=>{errors.push(s); console.log("ERROR: "+s)};
const warn=s=>{warnings.push(s);console.log("WARNING: "+s)};
const pass=s=>console.log("OK: "+s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const files=["index.html","physics-interactive.html"];
let scripts=0;
let server,browser,temp,ws;


function fixTitles(){
 const name="index.html";
 const t=JSON.parse(Buffer.from("eyJvbGRUaXRsZSI6ItCf0L7Qu9C40LPRgNCw0YTQuNGP0LvRi9KbINCx0LDRgdC/0LAg0LHQsNKT0YvRgtGLINCx0L7QudGL0L3RiNCwINC60L7Qu9C70LXQtNC2INGB0YLRg9C00LXQvdGC0YLQtdGA0ZbQvdC1INCw0YDQvdCw0LvSk9Cw0L0g0YTQuNC30LjQutCwINC/05nQvdGW0L3QtdC9INC20rHQvNGL0YEg0LTTmdC/0YLQtdGA0ZYiLCJuZXdUaXRsZSI6ItCk0LjQt9C40LrQsCDQv9OZ0L3RliDQsdC+0LnRi9C90YjQsCDRhtC40YTRgNC70YvSmyDQsdGW0LvRltC8INCx0LXRgNGDINGA0LXRgdGD0YDRgdGLIiwib2xkQ292ZXIiOiLQltKx0LzRi9GBINC005nQv9GC0LXRgNGWIiwibmV3Q292ZXIiOiLQptC40YTRgNC70YvSmyDQvtKb0YMg0YDQtdGB0YPRgNGB0YsiLCJvbGRJbnRybyI6ItCk0LjQt9C40LrQsCDQv9OZ0L3RltC90ZbSoyDRhtC40YTRgNC70YvSmyDQvtKb0YMg0YDQtdGB0YPRgNGB0Ysg0LbSsdC80YvRgSDQtNOZ0L/RgtC10YDRliDQvdC10LPRltC30ZbQvdC00LUg05nQt9GW0YDQu9C10L3Qs9C10L0uIiwibmV3SW50cm8iOiLQkdKx0Lsg0YbQuNGE0YDQu9GL0psg0LHRltC70ZbQvCDQsdC10YDRgyDRgNC10YHRg9GA0YHRiyDQutC+0LvQu9C10LTQtiDRgdGC0YPQtNC10L3RgtGC0LXRgNGW0L3RltKjINGE0LjQt9C40LrQsCDQv9OZ0L3RltC9INC80LXSo9Cz0LXRgNGD0ZbQvdC1INCw0YDQvdCw0LvSk9Cw0L0uIiwib2xkTGFiZWwiOiLQltKx0LzRi9GBINC005nQv9GC0LXRgNGW0L3RltKjINCw0LLRgtC+0YDRizoiLCJuZXdMYWJlbCI6ItCm0LjRhNGA0LvRi9KbINCx0ZbQu9GW0Lwg0LHQtdGA0YMg0YDQtdGB0YPRgNGB0YvQvdGL0qMg0LDQstGC0L7RgNC70LDRgNGLOiIsImF1dGhvcjEiOiLQodGL0LPQsNC10LLQsCDQkNC50L3QsNGA0LAg0J3QsNC30LjQvNCx0LXQutC+0LLQvdCwIiwiYXV0aG9yMiI6ItCQ0LHRg9GB0LXQudGC0L7QstCwINCc0LXRgNGD0LXRgNGCINCd0LDRgdGL0YDQvtCy0L3QsCJ9","base64").toString("utf8"));
 const original=fs.readFileSync(name,"utf8");
 if(!original.includes('id="authors"')||!original.includes('id="labs"'))throw Error("Wrong index.html. No title changed.");
 const ref=original.indexOf('id="references"');
 let front=ref<0?original:original.slice(0,ref);
 const tail=ref<0?"":original.slice(ref);
 front=front.split(t.oldTitle).join(t.newTitle).split(t.oldLabel).join(t.newLabel).split(t.oldIntro).join(t.newIntro);
 let h=0,c=0;
 front=front.replace(/<h1\s+class="mis"[^>]*>[\s\S]*?<\/h1>/,()=>{h++;return '<h1 class="mis" data-t="'+t.newTitle+'"><span>'+t.newTitle+'</span></h1>'});
 front=front.replace(/(<div class="cv"><div class="cf">[\s\S]*?<b>)[\s\S]*?(<\/b>)/,(_,a,b)=>{c++;return a+"\u0424\u0438\u0437\u0438\u043a\u0430<br>"+t.newCover+b});
 if(h!==1||c!==1)throw Error("Home title or cover markup missing. No file changed.");
 const html=front+tail;
 if(html!==original){
  for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);
  fs.copyFileSync(name,"index-before-final-title-"+Date.now()+".bak");
  fs.writeFileSync(name,html,"utf8");
 }
 pass("Home title and book cover repaired");
}
function publish(){
 const url="https://github.com/Darkhan16001/PRINTMEDIA-PHYSICS-COR.git";
 const run=(args,opts={})=>cp.spawnSync("git",args,{cwd:root,stdio:"inherit",...opts});
 const git=(args)=>{const r=run(args);if(r.error||r.status!==0)throw Error("git "+args[0]+" failed (exit "+r.status+")")};
 const capture=(args)=>{
  const r=run(args,{encoding:"utf8",stdio:["ignore","pipe","inherit"]});
  if(r.error||r.status!==0)throw Error("git "+args[0]+" failed (exit "+r.status+")");
  return (r.stdout||"").trim();
 };
 const temporary=fs.mkdtempSync(path.join(os.tmpdir(),"PRINTMEDIA-PUBLISH-"));
 const dir=path.join(temporary,"repo");
 try{
  git(["clone","--depth","1","--single-branch","--branch","main",url,dir]);
  for(const f of files)fs.copyFileSync(path.join(root,f),path.join(dir,f));
  git(["-C",dir,"add","--",...files]);
  const diff=run(["-C",dir,"diff","--cached","--quiet"]);
  if(diff.status===1){
   git(["-C",dir,"-c","user.name=Darkhan16001","-c","user.email=275535038+Darkhan16001@users.noreply.github.com","commit","-m","PRINTMEDIA COR - Final verified website"]);
   git(["-C",dir,"push","origin","HEAD:main"]);
  }else if(diff.status!==0)throw Error("Git diff failed");
  const head=capture(["-C",dir,"rev-parse","HEAD"]);
  const remote=capture(["-C",dir,"ls-remote","origin","refs/heads/main"]).split(/\s+/)[0];
  if(!head||head!==remote)throw Error("Remote commit verification failed.");
  pass("GitHub main commit verified");
  console.log("PUBLISHED COMMIT: "+head);
  console.log("PRINTMEDIA - PUBLISH SUCCESS");
  console.log("https://darkhan16001.github.io/PRINTMEDIA-PHYSICS-COR/");
 }finally{
  try{fs.rmSync(temporary,{recursive:true,force:true,maxRetries:3,retryDelay:200})}catch{}
 }
}

function staticAudit(){
 for(const f of files){
  if(!fs.existsSync(path.join(root,f))){fail("Missing "+f);continue}
  const s=fs.readFileSync(path.join(root,f),"utf8");
  let count=0;
  for(const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if(/\btype\s*=\s*["']application\/(?:json|ld\+json)/i.test(m[1])||/\bsrc\s*=/i.test(m[1]))continue;
   count++;scripts++;try{new vm.Script(m[2],{filename:f+":script-"+count})}catch(e){fail(f+" script "+count+": "+e.message)}
  }
  pass(f+": "+count+" inline scripts parsed");
  if(s.includes("\uFFFD"))warn(f+": Unicode replacement character present");
  if(!/<\/html>/i.test(s))fail(f+": closing html tag missing");
 }
 if(!fs.existsSync("index.html"))return;
 const s=fs.readFileSync("index.html","utf8");
 for(let i=1;i<=13;i++){
  if(!new RegExp('id="lesson-'+i+'"').test(s))fail("Book lesson "+i+" section missing");
  if(!s.includes('data-open="lesson-'+i+'"'))fail("Book lesson "+i+" button missing");
 }
 let embedded=0, invalid=0;
 for(const m of s.matchAll(/data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)/g)){
  embedded++;
  const b=Buffer.from(m[2],"base64");
  const good=m[1]==="webp"?b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP":m[1]==="png"?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):b[0]===255&&b[1]===216;
  if(!good)invalid++;
 }
 if(invalid)fail(invalid+" invalid embedded image headers");
 if(scripts)pass("Total parsed JavaScript blocks: "+scripts);
 pass("Embedded images scanned: "+embedded);
 const cert=s.match(/<figure id="pmSharedCertificate"[^>]*>[\s\S]*?src="data:image\/jpeg;base64,([^"]+)"/);
 if(!cert||sha(Buffer.from(cert[1],"base64"))!==digest)fail("Shared certificate missing or modified");
 else pass("Shared certificate: exact original JPEG SHA-256");
 const portraits=[...s.matchAll(/class="slot has pmAuthorFixed"[^>]*>\s*<img[^>]*src="data:image\/[^;]+;base64,([^"]+)"/g)];
 if(portraits.length!==2)fail("Fixed author portraits: "+portraits.length+" / 2");
 else pass("Two fixed author portraits");
 if(!s.includes('id="pmAuthorSizeFix"'))warn("Compact author photo style not detected");
 const old=/\u0436\u04b1\u043c\u044b\u0441\s*(?:<br\s*\/?>\s*)?\u0434\u04d9\u043f\u0442\u0435\u0440\u0456/i;
 const title=s.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||"";
 const hero=s.match(/<h1\s+class="mis"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||"";
 const cover=s.match(/<div class="cv"><div class="cf">[\s\S]*?<b>([\s\S]*?)<\/b>/i)?.[1]||"";
 if([title,hero,cover].some(x=>old.test(x)))fail("Old workbook title still present on home page or book cover");
 else pass("Home and cover title checked");
}
function locateBrowser(){
 const dirs=[process.env.ProgramFiles,process.env["ProgramFiles(x86)"],process.env.LOCALAPPDATA].filter(Boolean);
 const paths=dirs.flatMap(d=>["Google/Chrome/Application/chrome.exe","Microsoft/Edge/Application/msedge.exe","Opera/launcher.exe"].map(f=>path.join(d,f)));
 return paths.find(p=>fs.existsSync(p))||process.env.PM_BROWSER||null;
}
async function browserAudit(){
 const exe=locateBrowser();
 if(!exe){warn("Chrome/Edge not found. Live browser audit NOT RUN.");return}
 const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".json":"application/json"};
 server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,"http://127.0.0.1");
   let f=path.resolve(root,"."+decodeURIComponent(url.pathname==="/" ? "/index.html":url.pathname));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end("Not found");return}
   res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream"});
   fs.createReadStream(f).pipe(res);
  }catch{res.writeHead(500);res.end()}
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 temp=fs.mkdtempSync(path.join(os.tmpdir(),"pm-audit-"));
 browser=cp.spawn(exe,["--headless=new","--no-first-run","--no-default-browser-check","--disable-gpu","--disable-background-networking","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+temp,"about:blank"],{stdio:"ignore",windowsHide:true});
 browser.on("error",e=>warn("Browser launch: "+e.message));
 const portFile=path.join(temp,"DevToolsActivePort");
 for(let i=0;i<100&&!fs.existsSync(portFile);i++)await sleep(150);
 if(!fs.existsSync(portFile))throw Error("Browser debugging port not available.");
 const port=fs.readFileSync(portFile,"utf8").split(/\r?\n/)[0];
 const targets=await(await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 const target=targets.find(t=>t.type==="page");
 if(!target)throw Error("Browser tab not available");
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",()=>j(Error("Browser connection failed")),{once:true})});
 let seq=0,pending=new Map(),contexts=new Map(),exceptionKeys=new Set();
 let currentCheck="Home";
 ws.addEventListener("message",e=>{
  let msg;try{msg=JSON.parse(e.data)}catch{return}
  if(msg.id){const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result)}}
  if(msg.method==="Runtime.exceptionThrown"){
   const d=msg.params.exceptionDetails;
   const desc=(d.exception?.description||d.text||"Unknown JavaScript error").split("\n")[0];
   const key=currentCheck+": "+desc;
   if(!exceptionKeys.has(key)){exceptionKeys.add(key);fail(key)}
  }
 });
 function send(method,params={}){
  return new Promise((resolve,reject)=>{
   const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+" timed out"))},30000);
   pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});
   ws.send(JSON.stringify({id,method,params}));
  });
 }
 async function evaluate(expression){
  const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).split("\n")[0]);
  return r.result.value;
 }
 async function navigate(relative){
  await send("Page.navigate",{url:base+relative});
  for(let i=0;i<100;i++){
   await sleep(150);
   try{if(await evaluate(`location.href.startsWith(${JSON.stringify(base+relative.split("#")[0])})&&(document.readyState==="complete"||document.readyState==="interactive")`))break}catch{}
  }
  await sleep(350);
 }
 const imgCheck=`(async()=>{
  const pics=[...document.images].filter(i=>i.getAttribute("src")&&i.getClientRects().length&&getComputedStyle(i).visibility!=="hidden");
  pics.forEach(i=>{i.loading="eager"});
  await Promise.all(pics.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.addEventListener("load",r,{once:true});i.addEventListener("error",r,{once:true});setTimeout(r,3500)})));
  return {count:pics.length,bad:pics.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.alt||i.getAttribute("src").slice(0,80))};
 })()`;
 async function inspectImages(){
  const img=await evaluate(imgCheck);stats.visibleImages=(stats.visibleImages||0)+img.count;
  if(img.bad.length)fail(currentCheck+": broken images: "+img.bad.join(", "));
 }
 await send("Runtime.enable");await send("Page.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:1600,height:900,deviceScaleFactor:1,mobile:false});
 await navigate("/index.html");
 await inspectImages();
 const home=await evaluate(`(()=>{
 const a=[...document.querySelectorAll("#authors #au .pmAuthorFixed")];
 const cert=document.querySelector("#pmSharedCertificate img");
 return {title:document.title,photos:a.map(x=>({w:Math.round(x.getBoundingClientRect().width),h:Math.round(x.getBoundingClientRect().height),image:x.querySelector("img")?.naturalWidth||0})),certificates:document.querySelectorAll("#pmSharedCertificate").length,certificateSize:cert?[cert.naturalWidth,cert.naturalHeight]:null,lessons:document.querySelectorAll('[data-open^="lesson-"]').length};
 })()`);
 console.log("HOME: "+JSON.stringify(home));
 if(home.photos.length!==2||home.photos.some(p=>!p.image))fail("Author portrait display");
 if(home.photos.some(p=>p.w>360||p.h>320))fail("Author photos still too large");
 if(home.certificates!==1||home.certificateSize?.join("x")!=="1787x1279")fail("Certificate display");
 if(await evaluate(`(()=>{const b=document.getElementById("pmSharedCertificateOpen");if(!b)return false;b.click();const d=document.getElementById("pmCertViewer");const open=!!d?.open;if(open)d.close();return open})()`))pass("Certificate enlargement button");
 else fail("Certificate enlargement button");
 for(let i=1;i<=13;i++){
  currentCheck="Book lesson "+i;
  try{
   const r=await evaluate(`(async()=>{location.hash="lesson-${i}";await new Promise(r=>setTimeout(r,100));const c=document.getElementById("lesson-${i}"),reader=document.getElementById("reader");return !!c&&!c.hidden&&!!reader&&!reader.hidden&&c.innerText.trim().length>30})()`);
   if(!r)fail(currentCheck+": not opened");
   else {stats.bookLessons=(stats.bookLessons||0)+1;await inspectImages()}
  }catch(e){fail(currentCheck+": "+e.message)}
 }
 pass("Book lesson navigation: "+(stats.bookLessons||0)+"/13");
 currentCheck="Interactive app";
 await navigate("/physics-interactive.html#lesson-1");
 const app=await evaluate('typeof enter==="function"&&typeof go==="function"');
 if(!app){fail("Interactive lesson controls not found");return}
 for(let i=0;i<13;i++){
  currentCheck="Interactive lesson "+(i+1);
  try{
   const stages=await evaluate(`(async()=>{const out=[];enter(${i});for(let j=0;j<8;j++){go(j);await new Promise(r=>setTimeout(r,45));const bar=document.querySelector(".stagebar"),content=document.getElementById("stage");out.push({stage:j+1,ok:!!bar&&bar.textContent.trim().startsWith((j+1)+" / 8")&&!!content&&content.textContent.trim().length>5,bad:[...(content?.querySelectorAll("img[src]")||[])].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.alt||"image")})}return out})()`);
   for(const item of stages){if(item.ok)stats.interactiveStages=(stats.interactiveStages||0)+1;else fail(currentCheck+" stage "+item.stage+": not opened");if(item.bad.length)fail(currentCheck+" stage "+item.stage+": broken images: "+item.bad.join(", "))}
  }catch(e){fail(currentCheck+": "+e.message)}
 }
 pass("Interactive stages: "+(stats.interactiveStages||0)+"/104");
 currentCheck="Tools";
 try{
  const board=await evaluate(`(()=>{
    if(typeof window.board!=="function")return null;
    window.board();
    const canvas=[document.getElementById("pmCanvas"),document.getElementById("boardCanvas")].find(c=>c&&c.getClientRects().length&&c.offsetWidth>0&&c.offsetHeight>0);
    if(!canvas)return null;
    const r=canvas.getBoundingClientRect();
    const tool=document.getElementById("pmTool"),color=document.getElementById("pmColor")||document.getElementById("pen");
    if(tool)tool.value="pen";
    if(color)color.value="#172b49";
    window.__pmAuditCanvas=canvas;
    window.__pmAuditBefore=canvas.toDataURL();
    return {id:canvas.id,x:r.x+r.width*.28,y:r.y+r.height*.35,x2:r.x+r.width*.48,y2:r.y+r.height*.55};
  })()`);
  if(!board)fail("Interactive board did not open");
  else{
    pass("Interactive board opens ("+board.id+")");
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:board.x,y:board.y});
    await send("Input.dispatchMouseEvent",{type:"mousePressed",x:board.x,y:board.y,button:"left",buttons:1,clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:board.x2,y:board.y2,button:"left",buttons:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:board.x2,y:board.y2,button:"left",buttons:0,clickCount:1});
    await sleep(100);
    const drawn=await evaluate("window.__pmAuditCanvas.toDataURL()!==window.__pmAuditBefore");
    if(drawn)pass("Interactive board drawing works");else fail("Interactive board drawing did not change canvas");
    await evaluate(`(()=>{const close=document.getElementById("pmClose");if(close)close.click();else if(typeof closeModal==="function")closeModal();return true})()`);
  }
  const timer=await evaluate(`(()=>{if(typeof timerModal!=="function")return false;timerModal();const e=document.getElementById("timerBig");const ok=!!e&&e.getClientRects().length>0;if(typeof closeModal==="function")closeModal();return ok})()`);
  if(timer)pass("Timer opens");else fail("Timer did not open");
 }catch(e){fail("Tool controls: "+e.message)}
 stats.browserComplete=true;
}
(async()=>{
 console.log("===== PRINTMEDIA FULL AUDIT =====");
 try{if(process.argv.includes("--fix-title"))fixTitles();staticAudit();await browserAudit()}catch(e){fail("Audit incomplete: "+e.message)}
 finally{
  if(ws)try{ws.close()}catch{}
  if(browser)try{browser.kill()}catch{}
  if(server)server.close();
  if(temp){await sleep(300);try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:2,retryDelay:100})}catch{}}
 }
 console.log("===== AUDIT RESULT =====");
 console.log("JavaScript syntax blocks: "+scripts);
 console.log("Book lessons: "+(stats.bookLessons||0)+"/13");
 console.log("Interactive stages: "+(stats.interactiveStages||0)+"/104");
 console.log("Visible image checks: "+(stats.visibleImages||0));
 console.log("Live browser audit: "+(stats.browserComplete?"COMPLETED":"INCOMPLETE"));
 console.log("ERRORS: "+errors.length);
 console.log("WARNINGS: "+warnings.length);
 if(errors.length||warnings.length)console.log("Review the messages above.");
 else console.log("All implemented checks passed.");

 const complete=errors.length===0&&warnings.length===0&&stats.browserComplete&&stats.bookLessons===13&&stats.interactiveStages===104;
 if(process.argv.includes("--publish")){
  if(complete){try{publish()}catch(e){fail("Publication failed: "+e.message);process.exitCode=1;return}}
  else{console.log("GITHUB NOT CHANGED: Audit must fully pass.");process.exitCode=1;return}
 }
 process.exitCode=errors.length?1:0;
})()
