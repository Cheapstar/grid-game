import { specials, status, unavailable } from './specials.js';
import { roster, characters } from './characters/index.js';
import { showPortrait } from './roster-menu.js';
import { kits, rules } from './rules.js';
const $=s=>document.querySelector(s);
const names=['Employees','Management'];
function text(el,value) {
  if(el.textContent!==String(value))el.textContent=value;
}

export function lineup(start) {
  const choices=[characters.worker,characters.ceo];
  let side=0,mode='solo',size=1;
  const dialog=$('#lineup');
  const sides=names.map((name,i)=>{
    const section=document.createElement('section');
    section.innerHTML='<h3>'+name+' <b></b></h3><div></div><p></p>';
    for(const c of roster.filter(c=>c.team===name)){
      const btn=document.createElement('button');
      btn.dataset.pick=c.id;
      btn.innerHTML='<span></span>'+c.name;
      showPortrait(btn.firstChild,c.portrait);
      btn.onclick=()=>{choices[i]=c;update();};
      section.querySelector('div').append(btn);
    }
    $('#lineup-choices').append(section);
    return section;
  });
  function update(){
    sides.forEach((section,i)=>{
      text(section.querySelector('b'),side===i?'P1':mode==='local'?'P2':'CPU');
      for(const b of section.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.pick===choices[i].id);
      text(section.querySelector('p'),[...kits[choices[i].id].map(m=>m.label),specials[choices[i].id]].join('  /  '));
    });
    text($('#goal'),'First to '+(size===1?rules.duel:rules.teams)+' KOs · '+rules.seconds+'s');
    for(const b of dialog.querySelectorAll('.switch button'))
      b.setAttribute('aria-pressed',b.id===mode||Number(b.dataset.size)===size);
  }
  $('#swap-side').onclick=()=>{side=1-side;update();};
  for(const m of ['solo','local'])$('#'+m).onclick=()=>{mode=m;update();};
  for(const b of dialog.querySelectorAll('[data-size]'))b.onclick=()=>{size=Number(b.dataset.size);update();};
  function play(training){
    dialog.close();
    start(choices[side],training?{}:{mode,size,opponent:choices[1-side],incidents:$('#incidents').checked,seed:Date.now()>>>0});
  }
  $('#training').onclick=()=>play(true);
  $('#start-round').onclick=()=>play(false);
  dialog.oncancel=e=>{e.preventDefault();play(true);};
  return current=>{
    if(current){
      side=Number(current.team==='Management');
      choices[side]=characters[current.id];
    }
    update();dialog.showModal();
  };
}

export function updateRound(game) {
  const m=game.match, board=$('#scoreboard'), card=$('#curtain'), bar=$('#kits');
  $('#app').classList.toggle('scored',!!m);
  board.hidden=bar.hidden=!m;
  card.hidden=!m || m.active;
  const notice=$('#notice');
  notice.hidden=!m?.active||(!m.incident && m.phase!=='overtime');
  const calls=$('#declarations');
  const visible=m?.active?game.declarations:[];
  while(calls.firstChild && !visible.includes(calls.firstChild.cast))calls.firstChild.remove();
  for(const cast of visible.slice(calls.childElementCount)){
    const row=document.createElement('div');
    row.cast=cast;
    row.className=cast.team?'management':'employee';
    const actor=document.createElement('small');
    actor.textContent=cast.actor;
    row.append(actor,cast.move);
    calls.append(row);
  }
  if(!m)return;
  text(notice,m.incident?.message??'Sudden death');
  text($('#timer'),Math.ceil(m.time));
  text($('#left-score'),m.score[0]);text($('#right-score'),m.score[1]);
  if(bar.dataset.players!==game.humans.map(f=>f.character.id).join()){
    bar.dataset.players=game.humans.map(f=>f.character.id).join();
    bar.replaceChildren();
    for(const f of game.humans){
      const row=document.createElement('section');
      const keys=f.id?[',','.','P','O','/', ';',"'"]:['J','K','L','U','C','Q','E'];
      row.className=f.team?'management':'employee';
      row.innerHTML='<strong>P'+(f.id+1)+' · '+f.character.name+'</strong> <b></b><div></div>';
      const actions=[...f.character.kit.map(m=>m.label),specials[f.character.id],'Grab','Smash','Gear'];
      actions.forEach((label,i)=>{
        const b=document.createElement('button');
        b.innerHTML='<kbd>'+keys[i]+'</kbd> <span>'+label+'</span>';
        b.onclick=()=>{
          if(i<3)game.attack(f,i);
          else if(i===3)game.faction(f);
          else if(i===6)game.equip(f);
          else game.interact(f,i===5);
        };
        row.querySelector('div').append(b);
      });
      bar.append(row);
    }
  }
  for(const f of game.humans){
    const row=bar.children[f.id],buttons=row.querySelectorAll('button');
    text(row.querySelector('b'),f.respawn?'Returning in '+Math.ceil(f.respawn):[f.hp+' HP',f.protection?'Protected':status(f)].filter(Boolean).join(' · '));
    const reason=unavailable(game,f);
    buttons[3].disabled=!!f.ability || !!reason;
    buttons[3].title=reason??specials[f.character.id];
    text(buttons[3].lastChild,f.ability?Math.ceil(f.ability)+'s':specials[f.character.id]);
    text(buttons[4].lastChild,f.held?'Throw '+f.held.kind:'Grab');
    buttons[6].hidden=f.gear?.state!=='equipped';
  }
  if(card.hidden)return;
  const result=m.phase==='result',intro=m.phase==='intro';
  card.classList.toggle('result',result);
  $('#skip').hidden=!intro;
  $('#rematch').hidden=$('#reselect').hidden=!result;
  text(card.querySelector('small'),result?'Final score  /  '+m.score.join(' – '):intro?(m.time>3.25?'5:59 PM · End of shift':'6:00 PM · New message'):'First to '+m.win+' KOs');
  text(card.querySelector('h2'),result?(m.winner===null?'Draw':names[m.winner]+' win'):intro?(m.time>3.25?'Time to clock out':'Just a quick task before you leave.'):Math.ceil(m.time));
  text(card.querySelector('p'),result?names.map((n,i)=>n+' · '+m.score[i]+' KOs · '+m.propKO[i]+' with objects').join('     /     '):
    intro?'':'WASD move · Shift run · Space jump · Hold Tab to squat · C grab / throw');
}
