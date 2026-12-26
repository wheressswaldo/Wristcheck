/** Hand a picture to the share sheet on touch devices, where saving starts, and download it elsewhere. */
export async function sharePhoto(picture:Blob,title:string){
 const file=new File([picture],title.replace(/[^\p{L}\d_ ×.-]/gu,'')+'.png',{type:'image/png'})
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{
   await navigator.share({files:[file],title})
  }catch(error){
   if((error as Error).name!=='AbortError')throw error
  }
  return
 }
 const link=document.createElement('a')
 link.download=file.name
 link.href=URL.createObjectURL(file)
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
