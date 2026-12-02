// ---------- voice ----------
let ruVoice = null;
function pickVoice(){ const v = speechSynthesis.getVoices(); ruVoice = v.find(x=>/^ru/i.test(x.lang) && /Milena|Google|Natural/i.test(x.name)) || v.find(x=>/^ru/i.test(x.lang)) || null; }
if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, delay=0){ return; /* voice disabled */
  if(!('speechSynthesis' in window)) return;
  setTimeout(()=>{ try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang='ru-RU'; if(ruVoice) u.voice = ruVoice;
    u.rate = .95; u.pitch = 1.15; speechSynthesis.speak(u);
  }catch(e){} }, delay);
}
const PRAISE = ['Молодец!','Правильно!','Ура! Подходит!','Отлично!','Здорово!'];
const pick = a => a[Math.floor(Math.random()*a.length)];

