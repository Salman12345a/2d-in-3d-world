const {bundle}=require("@remotion/bundler");
const {renderMedia,selectComposition}=require("@remotion/renderer");
const path=require("node:path");
const fs=require("node:fs");
const [dest,width="1080",range="0-1889",jobCount="2"]=process.argv.slice(2);
(async()=>{
 const out=path.resolve(dest);
 if(fs.existsSync(out))throw new Error("Use a fresh render path");
 const chromiumOptions={gl:"angle"};
 const serveUrl=await bundle({entryPoint:path.resolve("src/videos/milo/index.tsx"),publicDir:null});
 const comp=await selectComposition({serveUrl,id:process.env.MILO_ALT==="1"?"MiloAlt":"MiloShort",chromiumOptions});
 const w=Number(width),height=w*16/9;
 let previous=-1;
 const start=Date.now();
 const frameRange=range.split("-").map(Number);
 console.log("Rendering",range,"at",w,height);
 await renderMedia({serveUrl,composition:{...comp,width:w,height},frameRange,
  outputLocation:out,codec:"h264",crf:15,imageFormat:"jpeg",jpegQuality:96,
  concurrency:Number(jobCount),chromiumOptions,timeoutInMilliseconds:180000,muted:true,
  onProgress:({renderedFrames:r})=>{
    if(r>0 && (r>=previous+25||previous===-1)){
      previous=r;
      const t=(Date.now()-start)/1000;
      console.log(r,"frames in",t.toFixed(1),"s,",(r/t).toFixed(2),"fps");
    }
  }});
 console.log("Done",out,(Date.now()-start)/1000);
})().catch(e=>{console.error(e);process.exit(1)});
