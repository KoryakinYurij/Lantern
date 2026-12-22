const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1250,height:940},offline:true});
  page.on('pageerror',err=>{console.log(err);process.exitCode=2});
  for(const name of ['sun','night']){
    await page.goto(pathToFileURL(path.resolve('outputs/Workshop/'+name+'.html')).href+'#sheet');
    if(process.exitCode)break;
    await page.screenshot({path:'work/'+name+'-proof.png',fullPage:true});
  }
 }finally{await browser.close()}
})();
