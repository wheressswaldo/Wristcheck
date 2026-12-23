// Make the picker thumbnail of every scene that has none: node scripts/scene-thumbnails.mjs
// Add --all to make them all again.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {presets} from '../src/environments.ts'
const WIDTH=300,HEIGHT=200
const jobs=presets.flatMap(({image})=>image?[{image,file:'public/scenes/'+image.replace(/\.\w+$/,'')+'.webp'}]:[])
 .filter(({file})=>process.argv.includes('--all')||!existsSync(file))
mkdirSync('public/scenes',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 for(const {image,file} of jobs){
  const type=image.endsWith('.png')?'png':image.endsWith('.webp')?'webp':'jpeg'
  const picture=await page.evaluate(async([source,width,height])=>{
   const photo=new Image()
   photo.src=source
   await photo.decode()
   const canvas=Object.assign(document.createElement('canvas'),{width,height}),draw=canvas.getContext('2d')
   const scale=Math.max(width/photo.width,height/photo.height),w=photo.width*scale,h=photo.height*scale
   draw.imageSmoothingQuality='high'
   draw.drawImage(photo,(width-w)/2,(height-h)/2,w,h)
   return canvas.toDataURL('image/webp',.85)
  },[`data:image/${type};base64,`+readFileSync('public/'+image,'base64'),WIDTH,HEIGHT])
  writeFileSync(file,Buffer.from(picture.split(',')[1],'base64'))
  console.log(file)
 }
}finally{await browser.close()}
