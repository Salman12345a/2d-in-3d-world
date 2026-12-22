const {bundle}=require('@remotion/bundler');
const {renderStill,selectComposition,openBrowser}=require('@remotion/renderer');
const path=require('node:path'),fs=require('node:fs');
const out=process.argv[2],frames=process.argv[3].split(',').map(Number);
(async()=>{
const chromiumOptions={gl:'angle'},browser=await openBrowser("chrome",{chromiumOptions});
const serveUrl=await bundle({entryPoint:path.resolve('src/videos/milo/index.tsx'),publicDir:null});
try {
 const opts={serveUrl,chromiumOptions,puppeteerInstance:browser};
 const comp=await selectComposition({...opts,id:process.env.MILO_ALT==="1"?"MiloAlt":"MiloShort"});
 const w=Number(process.argv[4]||432);
 const composition={...comp,width:w,height:w*16/9};
 fs.mkdirSync(out,{recursive:true});
 const run=async()=>{while(frames.length){
   const frame=frames.shift();
   await renderStill({...opts,composition,frame,output:path.join(out,frame+".jpg"),imageFormat:"jpeg",jpegQuality:94,timeoutInMilliseconds:120000});
   console.log(frame);
 }};
 await Promise.all([run(),run()]);
} finally {await browser.close({silent:true})}
})().catch(e=>{console.error(e);process.exit(1)});
