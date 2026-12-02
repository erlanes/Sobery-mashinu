const WIMG = __WRONG__;
const WRONG_ALL = [
  {id:'propeller',name:'Пропеллер'},{id:'battery',name:'Аккумулятор'},{id:'brush',name:'Щётка'},{id:'spring',name:'Амортизатор'},
  {id:'track',name:'Гусеница'},{id:'sail',name:'Парус'},{id:'anchor',name:'Якорь'},{id:'tail',name:'Хвост самолёта'},
  {id:'hose',name:'Пожарный рукав'},{id:'lightbar',name:'Мигалка'},{id:'headlight',name:'Фара'},{id:'muffler',name:'Глушитель'},
  {id:'motor',name:'Лодочный мотор'},{id:'bumper',name:'Бампер'},
  {id:'skis',name:'Лыжи'},{id:'handlebar',name:'Руль мотоцикла'},{id:'seat',name:'Сидушка'},{id:'wing',name:'Крыло самолёта'},
  {id:'jerrycan',name:'Канистра'},{id:'winch',name:'Лебёдка'}];
// Every machine lives in assets/machines/<id>/ (see docs/adding-a-machine.md):
//   art.json   — the finished picture cut into parts, slot boxes, wheels, extra geometry for its finale
//   bg.svg     — its background
//   level.json — title, colour, slots, tray parts, wrong parts, voice phrases, finale name (act)
// The build puts them here, in the order of assets/machines/machines.json.
const MACHINES = __MACHINES__;
const LEVELS = MACHINES.map(m => {
  const lv = Object.assign({T: m.art, bg: m.bg}, m.level), w = lv.wrong;
  // wrong parts: an explicit list, or {allExcept:[...]} — every wrong part except a few that would look right on this machine
  if(!Array.isArray(w)) lv.wrong = WRONG_ALL.map(x=>x.id).filter(id => !(w.allExcept || []).includes(id));
  return lv;
});
let easyMode = false; try{ easyMode = localStorage.getItem('mode') === 'easy'; }catch(e){}
let lv = 0, L = LEVELS[0], T = L.T, SLOTS = L.slots, ITEMS = [], RATIO = 1;

