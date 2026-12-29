/* RingstadStallarna: avbokningsknapp för 10-kort. Laddas efter sidans huvudscript. */
(()=>{'use strict';
const root=document.getElementById('bookingList');
if(!root)return;
const base='https://demanqazbewubywncgst.supabase.co';
const key='sb_publishable_asApF37M5MQuVdovd5aKyw_X_lOPqMT';
let busy=false;
const todaySE=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function addButtons(){
  root.querySelectorAll('.item').forEach(card=>{
    if(card.querySelector('[data-cancel]'))return;
    const lines=card.querySelectorAll('div');
    if(lines.length<3 || !lines[2].textContent.includes('10-kort'))return;
    const match=lines[0].textContent.match(/^Bokning\s+(\d+)$/);
    const date=lines[1].textContent.match(/^(\d{4}-\d{2}-\d{2})\s*·\s*(\d{2}):00/);
    if(!match||!date)return;
    const hour=Number(date[2]);
    const nowHour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Stockholm',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
    if(date[1]<todaySE()||(date[1]===todaySE()&&hour<=nowHour))return;
    const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Avboka';button.dataset.cancel=match[1];
    const status=document.createElement('p');status.setAttribute('role','status');status.className='status';
    button.addEventListener('click',async()=>{
      if(busy)return;
      const id=Number(button.dataset.cancel);
      if(!Number.isSafeInteger(id)||id<=0)return;
      if(!confirm(`Vill du verkligen avboka bokning ${id}? Ett tillfälle återförs till ditt 10-kort.`))return;
      busy=true;button.disabled=true;status.textContent='Avbokar…';
      try{
        if(!window.supabase?.createClient)throw Error('Inloggningen kunde inte läsas.');
        const authClient=window.supabase.createClient(base,key);
        const {data:{session},error:sessionError}=await authClient.auth.getSession();
        if(sessionError)throw sessionError;
        const token=session?.access_token;
        if(!token)throw Error('Logga in igen innan du avbokar.');
        const response=await fetch(base+'/rest/v1/rpc/ridhus_cancel_card_booking',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({p_booking_id:id})});
        const result=await response.json().catch(()=>null);
        if(!response.ok)throw Error(result?.message||'Avbokningen misslyckades.');
        status.textContent='Bokningen avbokades. Uppdatera kort och bokningar.';
        card.remove();
        document.getElementById('refreshCards')?.click();
        document.getElementById('refreshBookings')?.click();
      }catch(error){status.textContent=error.message;button.disabled=false;}finally{busy=false;}
    });
    card.append(button,status);
  });
}
new MutationObserver(addButtons).observe(root,{childList:true,subtree:true});addButtons();
})();
