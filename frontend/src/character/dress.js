export function dress(model,f) {
  const equipped=f.gear?.state==='equipped';
  if(model.pack)model.pack.visible=equipped && f.move?.gear!=='backpack';
  if(f.character.id==='worker'){
    model.tieUpper.visible=model.knot.visible=!f.gear || (equipped && f.move?.gear!=='tie');
  }
  if(model.footwear){
    for(const part of model.footwear)part.visible=!f.gear || equipped;
    model.sock.visible=!model.footwear[0].visible;
  }
}
