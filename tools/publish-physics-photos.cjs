const fs=require("fs");
const path=require("path");
const os=require("os");
const crypto=require("crypto");
const cp=require("child_process");

const root=process.cwd();
const url="https://github.com/Darkhan16001/PRINTMEDIA-PHYSICS-COR.git";
const folder="physics-photos";
const names=Array.from({length:40},(_,i)=>"p"+String(i).padStart(2,"0")+".jpg");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const run=(args,opts={})=>cp.spawnSync("git",args,{cwd:root,stdio:"inherit",...opts});
const git=args=>{const x=run(args);if(x.error||x.status!==0)throw Error("git "+args[0]+" failed (exit "+x.status+")")};
const capture=args=>{const x=run(args,{encoding:"utf8",stdio:["ignore","pipe","inherit"]});if(x.error||x.status!==0)throw Error("git "+args[0]+" failed");return x.stdout.trim()};
function imageType(b){
 if(b[0]===255&&b[1]===216)return "JPEG";
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return "PNG";
 if(b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP")return "WEBP";
 if(/^GIF8[79]a/.test(b.subarray(0,6).toString()))return "GIF";
 return "";
}
function main(){
 const hashes=new Map();
 for(const name of names){
  const p=path.join(root,folder,name);
  if(!fs.existsSync(p))throw Error("Missing local photo: "+folder+"/"+name);
  const b=fs.readFileSync(p);
  if(!imageType(b)||b.length<1000)throw Error("Invalid photo: "+name);
  hashes.set(name,sha(b));
 }
 if(new Set(hashes.values()).size!==40)throw Error("Duplicate photos detected. No publication.");
 console.log("LOCAL PHOTOS VERIFIED: 40 / 40, UNIQUE: 40");
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),"PRINTMEDIA-PHOTOS-"));
 const dir=path.join(temp,"repo");
 try{
  git(["clone","--depth","1","--single-branch","--branch","main",url,dir]);
  const index=fs.readFileSync(path.join(dir,"index.html"),"utf8");
  const required=[...new Set([...index.matchAll(/physics-photos\/(p\d{2}\.jpg)/g)].map(m=>m[1]))];
  if(required.length!==40||names.some(n=>!required.includes(n)))throw Error("Published photo list is not the expected set of 40. Nothing changed.");
  const target=path.join(dir,folder);
  fs.mkdirSync(target,{recursive:true});
  for(const name of names){
   const dst=path.join(target,name);
   fs.copyFileSync(path.join(root,folder,name),dst);
   if(sha(fs.readFileSync(dst))!==hashes.get(name))throw Error("Copy validation failed: "+name);
  }
  console.log("PUBLISHED HTML PHOTO REFERENCES: 40 / 40");
  console.log("STAGED PHOTO BYTES: ALL VERIFIED");
  git(["-C",dir,"add","--",...names.map(n=>folder+"/"+n)]);
  const diff=run(["-C",dir,"diff","--cached","--quiet"]);
  if(diff.status===1){
   git(["-C",dir,"-c","user.name=Darkhan16001","-c","user.email=275535038+Darkhan16001@users.noreply.github.com","commit","-m","Publish all 40 original physics lesson photographs"]);
   git(["-C",dir,"push","origin","HEAD:main"]);
  }else if(diff.status!==0)throw Error("Git diff failed");
  const head=capture(["-C",dir,"rev-parse","HEAD"]);
  const remote=capture(["-C",dir,"ls-remote","origin","refs/heads/main"]).split(/\s+/)[0];
  if(!head||head!==remote)throw Error("Remote commit verification failed.");
  console.log("COMMIT VERIFIED: "+head);
  console.log("PHYSICS PHOTOS PUBLISH SUCCESS: 40 / 40");
  console.log("https://darkhan16001.github.io/PRINTMEDIA-PHYSICS-COR/");
 }finally{
  try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:200})}catch{}
 }
}
try{main()}catch(e){console.error("ERROR: "+e.message);process.exitCode=1}
