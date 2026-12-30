const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const vm = require("vm");

const decode = s => Buffer.from(s, "base64").toString("utf8");
const first = decode("0KHRi9Cz0LDQtdCy0LAg0JDQudC90LDRgNCwINCd0LDQt9C40LzQsdC10LrQvtCy0L3QsA==");
const second = decode("0JDQsdGD0YHQtdC50YLQvtCy0LAg0JzQtdGA0YPQtdGA0YIg0J3QsNGB0YvRgNC+0LLQvdCw");
const labels = JSON.parse(decode("eyJ0aXRsZSI6ICLQkNCy0YLQvtGA0LvRi9KbINC60YPTmdC70ZbQuiIsICJub3RlIjogIjIwMjUg0LbRi9C70pPRiyDQutGD05nQu9GW0Log0KHRi9Cz0LDQtdCy0LAg0JDQudC90LDRgNCwINCd0LDQt9C40LzQsdC10LrQvtCy0L3QsCDQsNGC0YvQvdCwINGA05nRgdGW0LzQtNC10LvQs9C10L0uIiwgIm9wZW4iOiAi0q7Qu9C60LXQudGC0ZbQvyDSm9Cw0YDQsNGDIn0="));
const digest = "37d9ca52021a75eae24d214eb3400627ae93033a8948692b5eb76afbb7ae5493";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

async function main(){
    const file="index.html";
    if(!fs.existsSync(file))throw Error("Open the PHYSICS-LAB-COR folder.");
    let html=fs.readFileSync(file,"utf8");
    const id=html.indexOf('id="authors"');
    const start=html.lastIndexOf("<section",id);
    const end=html.indexOf("</section>",id);
    if(id<0||start<0||end<0)throw Error("Authors section not found. Nothing changed.");
    let section=html.slice(start,end);
    if(!section.includes("<h3>"+first+"</h3>")||!section.includes("<h3>"+second+"</h3>")){
        throw Error("Both author cards not found. Nothing changed.");
    }

    const imagePath=path.join("assets","ainara-certificate.jpg");
    let bytes=fs.existsSync(imagePath)?fs.readFileSync(imagePath):null;
    if(!bytes||sha(bytes)!==digest){
        const embedded=section.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/g)||[];
        for(const entry of embedded){
            const candidate=Buffer.from(entry.split(",")[1],"base64");
            if(sha(candidate)===digest){bytes=candidate;break}
        }
    }
    if(!bytes||sha(bytes)!==digest){
        const ref=process.argv[2]||"main";
        if(!/^[a-zA-Z0-9_-]+$/.test(ref))throw Error("Invalid source revision.");
        const r=await fetch("https://raw.githubusercontent.com/Darkhan16001/PRINTMEDIA-PHYSICS-COR/"+ref+"/assets/ainara-certificate.jpg",{signal:AbortSignal.timeout(45000)});
        if(!r.ok)throw Error("Certificate download failed (HTTP "+r.status+").");
        bytes=Buffer.from(await r.arrayBuffer());
    }
    if(bytes.length!==681890||sha(bytes)!==digest)throw Error("Certificate checksum mismatch. Nothing changed.");

    section=section.replace(/<figure id="pmSharedCertificate"[^>]*>[\s\S]*?<\/figure>/g,"");
    section=section.replace(/<(label|div)\s+class="slot cert(?:\s[^"]*)?"[^>]*>[\s\S]*?<\/\1>/g,
        '<div class="slot cert pmCertificatePlaceholder" hidden aria-hidden="true"><input type="file" accept="image/*" hidden disabled></div>');
    const data="data:image/jpeg;base64,"+bytes.toString("base64");
    section+=`<figure id="pmSharedCertificate">
        <figcaption><h3>${labels.title}</h3><p>${labels.note}</p></figcaption>
        <button type="button" id="pmSharedCertificateOpen" aria-label="${labels.open}"><img alt="${labels.title}" src="${data}" width="1787" height="1279"><span>${labels.open} &#8599;</span></button>
    </figure>\n`;
    html=html.slice(0,start)+section+html.slice(end);

    const marker='document.querySelectorAll(".slot input").forEach((input,i)=>{';
    if(html.includes(marker)&&!html.includes(marker+"if(input.disabled)return;")){
        html=html.replace(marker,marker+"if(input.disabled)return;");
    }
    html=html.replace(/<style id="(?:pmCertificateFixed2026|pmSharedCertificateStyle)">[\s\S]*?<\/style>\s*/g,"");
    html=html.replace(/<script id="(?:pmCertificateScript|pmSharedCertificateScript)">[\s\S]*?<\/script>\s*/g,"");
    const style=`<style id="pmSharedCertificateStyle">
#authors .pmCertificatePlaceholder{display:none!important}
#pmSharedCertificate{width:100%;max-width:750px;margin:32px auto 0;padding:22px;box-sizing:border-box;background:var(--card,#fff);border:2px solid var(--ink,#111);border-radius:8px;box-shadow:4px 4px 0 var(--ink,#111)}
#pmSharedCertificate figcaption{margin:0 0 18px}
#pmSharedCertificate h3{font-size:clamp(22px,3vw,29px);line-height:1.2;margin:0 0 8px}
#pmSharedCertificate p{font-size:16px;line-height:1.5;margin:0}
#pmSharedCertificateOpen{display:block;width:100%;padding:0;background:#fff;color:#111;overflow:hidden;text-align:center;border:2px solid #111;border-radius:6px;cursor:zoom-in}
#pmSharedCertificateOpen img{display:block;width:100%;height:auto;max-height:580px;object-fit:contain;background:white}
#pmSharedCertificateOpen span{display:block;padding:12px;font-weight:800;background:#ffd400;border-top:2px solid #111;text-align:center}
#pmCertViewer{padding:0;border:0;background:transparent;max-width:96vw;max-height:95vh;overflow:auto}
#pmCertViewer::backdrop{background:rgba(0,0,0,.85)}
#pmCertViewer img{display:block;width:auto;height:auto;max-width:95vw;max-height:90vh;object-fit:contain;background:white}
#pmCertViewer button{position:sticky;top:0;float:right;background:white;color:black;border:2px solid black;border-radius:8px;padding:6px 12px;font-size:24px;cursor:pointer;z-index:1}
@media(max-width:650px){#pmSharedCertificate{padding:14px;max-width:350px;margin-top:24px}}
</style>\n`;
    const script=`<script id="pmSharedCertificateScript">
(()=>{
    const trigger=document.getElementById("pmSharedCertificateOpen");
    if(!trigger)return;
    const img=trigger.querySelector("img");
    if(!img)return;
    const box=document.createElement("dialog");
    box.id="pmCertViewer";
    const close=document.createElement("button");
    close.type="button";
    close.textContent="\u00d7";
    close.setAttribute("aria-label","Close");
    const large=document.createElement("img");
    large.alt=img.alt;
    box.append(close,large);
    document.body.append(box);
    trigger.addEventListener("click",()=>{
        large.src=img.src;
        if(!box.open)box.showModal();
    });
    close.addEventListener("click",()=>box.close());
    box.addEventListener("click",e=>{if(e.target===box)box.close()});
})();
</script>\n`;
    if(!html.includes("</head>")||!html.includes("</body>"))throw Error("Invalid HTML. Nothing changed.");
    html=html.replace("</head>",style+"</head>");
    html=html.replace("</body>",script+"</body>");
    let checked=0;
    for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){new vm.Script(m[1]);checked++}
    const cert=html.match(/<figure id="pmSharedCertificate">[\s\S]*?src="data:image\/jpeg;base64,([^"]+)"/);
    if(!cert||sha(Buffer.from(cert[1],"base64"))!==digest||html.split(data).length!==2)throw Error("Final certificate verification failed.");

    const backup=file+".before-shared-certificate-"+Date.now()+".bak";
    fs.copyFileSync(file,backup);
    fs.writeFileSync(file,html,"utf8");
    console.log("SHARED AUTHOR CERTIFICATE: OK");
    console.log("One certificate for both author cards");
    console.log("Original image: 1787 x 1279");
    console.log("JavaScript checks: "+checked);
    console.log("No selection required. Refresh the page.");
    console.log("Backup: "+backup);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
