const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const path=require('path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1280}});
  page.on('pageerror',e=>console.log(e));
  const file=pathToFileURL(path.resolve('work/view.html')).href;
  for(let i=2;i<process.argv.length;i++){
    await page.goto(file+'?'+process.argv[i]);
    await page.screenshot({path:'work/test'+i+'.png'});
  }
 }finally{await browser.close()}
})();
