const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const vm = require("vm");

const name = Buffer.from("0KHRi9Cz0LDQtdCy0LAg0JDQudC90LDRgNCwINCd0LDQt9C40LzQsdC10LrQvtCy0L3QsA==", "base64").toString("utf8");
const digest = "37d9ca52021a75eae24d214eb3400627ae93033a8948692b5eb76afbb7ae5493";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const filename = "index.html";
const imagePath = path.join("assets", "ainara-certificate.jpg");

async function main() {
    if (!fs.existsSync(filename)) throw Error("Open the PHYSICS-LAB-COR folder.");
    let html = fs.readFileSync(filename, "utf8");
    const a = html.indexOf("<h3>" + name + "</h3>");
    const b = html.indexOf('<div class="ac">', a);
    if (a < 0 || b <= a || !html.includes('id="authors"')) {
        throw Error("The new author-card design is not in this index.html. Nothing changed.");
    }
    let bytes = fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null;
    if (!bytes || sha(bytes) !== digest) {
        const ref = process.argv[2] || "main";
        if (!/^[a-zA-Z0-9_-]+$/.test(ref)) throw Error("Invalid source revision.");
        const r = await fetch("https://raw.githubusercontent.com/Darkhan16001/PRINTMEDIA-PHYSICS-COR/" + ref + "/assets/ainara-certificate.jpg", {signal: AbortSignal.timeout(45000)});
        if (!r.ok) throw Error("Certificate download failed (HTTP " + r.status + ").");
        bytes = Buffer.from(await r.arrayBuffer());
    }
    if (sha(bytes) !== digest) throw Error("Certificate checksum mismatch. Nothing changed.");
    if (bytes.length !== 681890) throw Error("Certificate size mismatch.");

    let part = html.slice(a, b);
    const rx = /<(label|div)\s+class="slot cert(?: has)?(?: pmCertFixed)?"[^>]*>[\s\S]*?<\/\1>/;
    if (!rx.test(part)) throw Error("Certificate card not found. Nothing changed.");
    part = part.replace(rx, () =>
        '<div class="slot cert has pmCertFixed">' +
        '<img alt="' + name + '" src="data:image/jpeg;base64,' + bytes.toString("base64") +
        '" width="1787" height="1279">' +
        '<input type="file" accept="image/*" hidden disabled></div>'
    );
    html = html.slice(0, a) + part + html.slice(b);
    const marker = 'document.querySelectorAll(".slot input").forEach((input,i)=>{';
    if (html.includes(marker) && !html.includes(marker + "if(input.disabled)return;")) {
        html = html.replace(marker, marker + "if(input.disabled)return;");
    }
    html = html.replace(/<style id="pmCertificateFixed2026">[\s\S]*?<\/style>\s*/g, "");
    html = html.replace(/<script id="pmCertificateScript">[\s\S]*?<\/script>\s*/g, "");

    const style = `<style id="pmCertificateFixed2026">
#authors #au .cert:not(.has){display:none!important}
#authors #au .pmCertFixed{display:block!important;position:relative!important;min-height:0!important;height:auto!important;aspect-ratio:1787/1279!important;width:calc(100% - 36px)!important;margin:0 18px 18px!important;overflow:hidden!important;background:#fff!important;border:2px solid var(--ink,#111)!important;border-radius:6px!important;cursor:zoom-in!important}
#authors #au .pmCertFixed img{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:contain!important;display:block!important;opacity:1!important}
#authors #au .pmCertFixed input{display:none!important}
#pmCertViewer{padding:0;border:0;background:transparent;max-width:96vw;max-height:95vh;overflow:auto}
#pmCertViewer::backdrop{background:rgba(0,0,0,.85)}
#pmCertViewer img{display:block;width:auto;height:auto;max-width:95vw;max-height:90vh;object-fit:contain;background:white}
#pmCertViewer button{position:sticky;top:0;float:right;background:white;color:black;border:2px solid black;border-radius:8px;padding:6px 12px;font-size:24px;cursor:pointer;z-index:1}
</style>\n`;
    const script = `<script id="pmCertificateScript">
(()=>{
    const slot=document.querySelector("#authors #au .pmCertFixed");
    if(!slot)return;
    const img=slot.querySelector("img");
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
    function show(){
        large.src=img.src;
        if(!box.open)box.showModal();
    }
    close.addEventListener("click",()=>box.close());
    box.addEventListener("click",e=>{if(e.target===box)box.close()});
    slot.tabIndex=0;
    slot.setAttribute("role","button");
    slot.setAttribute("aria-label",img.alt);
    slot.addEventListener("click",show);
    slot.addEventListener("keydown",e=>{
        if(e.key==="Enter"||e.key===" "){e.preventDefault();show()}
    });
})();
</script>\n`;
    html = html.replace("</head>", style + "</head>");
    html = html.replace("</body>", script + "</body>");

    let checked = 0;
    for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
        new vm.Script(m[1]);
        checked++;
    }
    const embedded = html.match(/class="slot cert has pmCertFixed">\s*<img[^>]*src="data:image\/jpeg;base64,([^"]+)"/);
    if (!embedded || sha(Buffer.from(embedded[1], "base64")) !== digest) throw Error("Final certificate verification failed.");
    const backup = filename + ".before-certificate-" + Date.now() + ".bak";
    fs.copyFileSync(filename, backup);
    fs.writeFileSync(filename, html, "utf8");
    console.log("AINARA CERTIFICATE: ORIGINAL QUALITY");
    console.log("1787 x 1279 - SHA-256 verified");
    console.log("JavaScript checks: " + checked);
    console.log("Automatic display and click to enlarge: READY");
    console.log("Backup: " + backup);
}
main().catch(err => { console.error(err.message); process.exitCode=1; });
