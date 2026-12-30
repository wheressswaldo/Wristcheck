import {chromium} from 'playwright'
import {createServer} from 'vite'

/** Opens the app of the development server in Chrome. `page.evaluate` can then use window.wristchecker. */
export async function openStudio({viewport={width:400,height:400},proxy=true}={}){
 const server=await createServer({server:{host:'127.0.0.1',watch:null},logLevel:'error'})
 let browser
 const close=async()=>{
  await browser?.close()
  await server.close()
 }
 try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader',...proxy?[]:['--no-proxy-server']]})
  const errors=[],open=async()=>{
   const page=await browser.newPage({viewport})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await page.goto(server.resolvedUrls.local[0])
   await page.waitForFunction(()=>window.wristchecker?.viewer.watchModel,null,{timeout:120000})
   return page
  }
  return {open,errors,close}
 }catch(error){
  await close()
  throw error
 }
}
