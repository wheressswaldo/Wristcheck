import {$,el,setIcon} from './dom.ts'

/** Chrome's offer to install the page, which a button may open later. */
type Offer=Event&{prompt():Promise<unknown>}

/**
 * The button beside the tools, on phones and tablets. In a browser it puts the app on the home screen, where it opens
 * without the browser's bars. There it reloads the page instead, which the missing bars would have done.
 */
export function setupInstall(){
 const button=$<HTMLButtonElement>('#install'),help=$<HTMLDialogElement>('#install-help')
 const agent=navigator.userAgent
 // An iPad calls itself a Mac, but has a touch screen.
 const apple=/iPhone|iPad|iPod/.test(agent)||/Macintosh/.test(agent)&&navigator.maxTouchPoints>1
 // Opened from the home screen icon.
 const installed=matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches||(navigator as {standalone?:boolean}).standalone===true
 if(!(apple||/Android/.test(agent)))return
 /** The bar of tools makes room for the button while it shows. */
 const show=(on:boolean)=>{
  button.hidden=!on
  document.body.classList.toggle('installable',on)
 }
 show(true)
 if(installed){
  setIcon(button,'rotate-cw')
  button.title='Refresh'
  button.setAttribute('aria-label','Refresh')
  button.onclick=()=>location.reload()
  return
 }

 let offer:Offer|null=null
 addEventListener('beforeinstallprompt',e=>{
  e.preventDefault()
  offer=e as Offer
  show(true)
 })
 addEventListener('appinstalled',()=>{
  show(false)
  help.close()
 })

 /** Apple lets no page add itself, and some Android browsers make no offer: say where to tap. */
 function explain(){
  // Chrome on an iPhone has Share in its address bar. Safari may keep it behind a menu.
  const share=/CriOS/.test(agent)?'Tap the Share button by the address bar.':'Tap the Share button. In Safari you may need to tap ••• first.'
  const steps=apple?[
   share,
   'Tap “Add to Home Screen”. You may need to scroll down.',
   'Keep “Open as Web App” on if it’s shown, then tap Add.'
  ]:[
   'Open your browser’s menu (⋮ or ☰).',
   'Tap “Add to Home screen” or “Install app”.',
   'Confirm, then open Wristchecker from your home screen.'
  ]
  $('#install-steps').replaceChildren(...steps.map(step=>el('li',step)))
  $('#install-else').textContent=apple?'Not in the list? Open this page in Safari.':'Not in the list? Open this page in Chrome.'
  help.showModal()
 }
 button.onclick=async()=>{
  if(!offer)return explain()
  // Each offer opens once.
  const asked=offer
  offer=null
  await asked.prompt()
 }
 $('#install-close').onclick=()=>help.close()
 // A tap beside the box closes it.
 help.onclick=e=>{if(e.target===help)help.close()}
}
