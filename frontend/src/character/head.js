import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';
import { details, fabric } from './wardrobe.js';
import { loft } from './geometry.js';

// Draw details on the face surface. The eyes, nose and jaw then turn together
// even in profile, without changing textures at specific camera angles.
function drawFace(canvas, expression, blink, palette, look) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.scale(canvas.width / 256, canvas.height / 256);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const { ink, skinDeep, skinShadow } = palette;
  const ivory = '#fff4dc';
  const shape = (d, fill, width = 0, stroke = ink) => {
    const path = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(path);
    }
  };
  const yelling = expression === 'yell' || expression === 'impact';
  const mood = look?.face;
  const tense = expression === 'grit' || yelling || mood === 'grit';
  const nervous = mood === 'nervous' && !tense;

  // A warm reflected plane under the eyes, with a cast shadow from the
  // fringe. The far side of the face still receives the shader's key light.
  shape('M0 0H256V170L233 164 219 136 197 106 189 115 170 75 145 99 149 90 110 111 119 76 80 108 91 88 49 121 36 183 0 148Z', skinShadow);
  shape('M0 48L76 88 36 129 39 167 24 153 29 180 0 161ZM256 52L214 93 230 150 235 132 249 173 256 156Z', skinDeep);
  shape('M0 157L50 176 76 210 126 239 182 212 216 168 256 158 256 256H0Z', '#753c2f99');
  shape('M71 181L109 159 128 162 133 193 97 195Z', '#ffaf6638');
  shape('M127 124L121 145 112 156 123 162 133 161 138 155 128 155Z', skinShadow);
  shape('M131 134L137 151 129 154Z', '#ffbc78');
  shape('M122 154L129 157 132 157 M135 158L139 154', null, 1.6, skinDeep);
  shape('M135 154L143 150 142 153Z', ink);

  for (const side of [1,-1]) {
    c.save();
    c.translate(128,0);
    c.scale(side,1);
    c.translate(-128,0);
    shape('M51 108L78 99 116 116 119 132 108 143 82 146 49 138Z', '#7e331679');
    shape('M48 145L61 149 104 143 79 151 59 151 65 159Z', skinShadow);
    shape('M65 158L90 152 84 156 79 156 67 162Z', '#ffd69777');
    shape('M59 151l-5 8 M64 152l-5 8 M69 152l-5 8', null, 1, skinDeep);
    // Tapered brush brows sit above the glasses.
    c.save();
    c.translate(0, look ? -7 : tense ? -3 : side > 0 ? -11 : -6);
    shape(nervous ? 'M53 105Q79 96 112 75L117 88Q86 107 53 105Z' : tense
      ? 'M50 85L74 81 118 109 116 117 103 114 73 91Z'
      : 'M48 92L72 83 114 102 119 111 107 109 74 94 79 97Z', ink);
    shape('M113 95L121 106 M93 107L79 104', null, 1.6, skinDeep);
    c.restore();
    if (!look && tense) {
      shape('M99 90L118 103 111 93Z M56 133L39 145 51 141Z', skinDeep);
    }
    if (blink) {
      shape('M62 116Q87 130 112 119 Q89 138 62 116', ink);
    } else {
      const eye = nervous ? 'M63 115Q88 86 111 113Q106 143 82 139Z'
        : mood === 'cool' && !tense ? 'M63 118L111 121Q84 139 68 130Z' : tense
        ? 'M65 110 Q88 110 112 119 L107 131 Q85 138 72 130Z'
        : 'M63 110 Q86 107 112 118 L105 133 Q85 140 71 132Z';
      shape(eye, ivory);
      c.save();
      c.clip(new Path2D(eye));
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(93,119,yelling ? 8 : 10.5,14,0,0,2*Math.PI);
      c.fill();
      shape('M85 123 Q93 130 101 123 Q93 138 85 123Z', '#a65b36');
      c.fillStyle = '#fffcec';
      c.beginPath();
      c.arc(89,119,look ? 2.7 : 4.2,0,Math.PI*2);
      c.fill();
      c.restore();
      shape('M56 108 Q80 102 113 117 L113 122 Q78 111 67 113 L72 126 66 121Z', ink);
      shape('M72 133 Q82 140 102 134 M64 129L60 132',null,1.6,skinDeep);
      if (tense) shape('M104 132l-9 5 M61 102L77 103 M114 110l4 8',null,2,skinDeep);
    }
    c.restore();
  }
  if (look?.stubble || look?.beard) {
    for (let x=72; x<188; x+=7) {
      const y=222-Math.abs(128-x)*.51;
      shape('M'+x+' '+y+'l-3 6',null,2.5,ink);
    }
  }
  if (look?.pinstripe || look?.doubleBreasted) {
    shape('M69 78Q112 65 159 74M105 83L133 81M72 158L88 152M165 152L181 158',null,1.7,skinDeep);
  }
  if (yelling) {
    shape('M93 197 Q101 167 126 168 Q156 166 164 193 L160 210 150 216 Q131 206 108 216 L94 209Z','#431628',4.5);
    shape('M101 185 Q127 157 158 183 L156 190 Q128 175 101 192Z',ivory);
    shape('M102 206 Q125 193 154 203 L149 213 Q128 204 108 213Z','#df7271');
  } else if (nervous) {
    shape('M96 190Q113 162 160 179L164 194Q134 180 96 197Z',ivory,3.2);
    shape('M53 133Q34 167 55 164Q61 161 53 133Z','#ffeacd',1.5,skinDeep);
  } else if (!tense && ['smirk','grin','smile'].includes(mood)) {
    shape('M92 177Q119 189 165 170Q150 206 112 194Z',mood==='smile'?'#a42f2c':ink,2.4);
    shape('M99 180Q132 189 161 173Q142 195 113 190Z',ivory);
  } else if (tense) {
    shape('M96 180 Q118 163 157 177 L161 191 Q128 185 98 195Z',ivory,3.6);
    shape('M103 183 Q116 180 130 181 M143 181L154 182 M105 191L109 185',null,1.7,skinDeep);
  } else {
    shape('M100 191L109 184 128 181 148 184 156 189 145 187 128 184 112 187Z', ink);
    shape('M116 197L136 195 131 198 123 199Z',skinDeep);
  }
  c.restore();
}

// Four brush patterns for locks of hair. V runs from root to tip so each
// reflected patch follows the bent strand, even when seen in profile.
function hairPaint(hair) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  const paint = (path, fill) => {
    c.fillStyle = fill;
    c.fill(new Path2D(path));
  };
  const color = '#' + hair.uniforms.uColor.value.getHexString();
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i * 128, 0);
    c.scale(1,4);
    c.fillStyle = color;
    c.fillRect(0,0,128,128);
    // Broad planes of shadow, then the broken, warm reflected band.
    paint('M0 0H128V59L112 51 91 27 105 39 46 21 18 39 10 87 0 111Z', '#100e14b8');
    paint('M0 57L20 92 48 108 46 89 58 99 96 73 82 92 121 56 128 50V128H0Z', '#0f0b10aa');
    paint('M0 114L9 58 24 40 20 65 30 75 13 67Z', '#16151b');
    paint('M118 68L98 115 107 108 126 50Z', '#08070c99');
    c.translate(0, [2,-6,9,17][i]);
    paint('M31 54L46 41 48 44 75 36 68 42 102 44 75 50 97 48 62 61 62 56 25 65 42 55Z', '#835c4e55');
    paint('M32 55L49 45 45 50 83 40 72 46 90 45 54 55 57 52 31 61 38 57Z', '#d78b5f47');
    paint('M67 42L81 39 71 42 67 45 51 49Z M38 55L41 52 55 49Z', '#ecb78c44');
    paint('M31 42L26 59 42 86 31 60Z M82 53L88 50 94 28 85 53 79 66Z', '#12131a99');
    c.restore();
  }
  const material = hair.clone();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  material.uniforms.uMap.value = texture;
  material.uniforms.uUseMap.value = 1;
  return material;
}

// A strand's tapered cross-section follows its centreline. The flattened
// width vector lies along the scalp, making the tufts legible at game scale.
function strand(outward, ...keys) {
  const curve = new THREE.CatmullRomCurve3(keys.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
  const normal = new THREE.Vector3(...outward);
  const positions = [], indices = [], uv = [];
  const rings = (keys.length-1) * 3;
  const sides = 8;
  for (let i = 0; i <= rings; i++) {
    const u = i/rings;
    const center = curve.getPoint(u);
    const axis = curve.getTangent(u);
    const width = new THREE.Vector3().crossVectors(normal, axis).normalize();
    const depth = new THREE.Vector3().crossVectors(axis, width);
    const n = Math.min(keys.length-2, Math.floor(i/3));
    const r = i === 0 ? 0 : THREE.MathUtils.lerp(keys[n][3],keys[n+1][3],i/3-n);
    for (let side=0;side<sides;side++) {
      const a = 2*Math.PI * side/sides;
      const p = center.clone().addScaledVector(width,Math.cos(a)*r).addScaledVector(depth,Math.sin(a)*r*.47);
      positions.push(p.x,p.y,p.z);
      uv.push(.5 + .49 * Math.cos(a), 1 - u);
      if (!i) continue;
      const k = (i-1)*sides + side, next = (i-1)*sides + (side+1)%sides;
      indices.push(k,next,k+sides, next,next+sides,k+sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildHair(head, hair, fine, ink) {
  const cap = loft([
    [-.009,.084,.095,-.012], [.021,.111,.121,-.013], [.068,.118,.122,-.013],
    [.113,.096,.102,-.013], [.144,.058,.067,-.009,.011], [.158,.002,.002,-.013,.017],
  ], 32, (p, a, i) => {
    p.y += (.079*Math.cos(a)+.008*Math.sin(a*7))*Math.max(0,1-i/3);
  });
  const crownMesh = createOutlinedMesh(cap, hair, ink);
  crownMesh.children[0].name = 'crown';
  head.add(crownMesh);
  const locks = [];
  const front = [0,.15,1];
  const crown = [0,1,.1];
  // Side part and overlapping fringe. Unequal lengths leave the brows visible.
  locks.push(
    strand(front, [.027,.141,.037,.02], [-.026,.124,.078,.052], [-.079,.074,.089,.031], [-.118,.054,.065,.012], [-.143,.064,.053,0]),
    strand(front, [.029,.145,.046,.012], [-.005,.11,.109,.036], [-.06,.065,.113,.021], [-.086,.046,.102,0]),
    strand(front, [.034,.138,.058,.021], [.029,.083,.109,.029], [.004,.062,.125,.018], [-.024,.029,.126,0]),
    strand(front, [-.012,.127,.081,.009], [-.009,.092,.124,.011], [-.043,.037,.123,0]),
    strand(front, [.046,.115,.088,.004], [.04,.063,.117,.014], [.049,.032,.116,0]),
    strand(front, [.023,.14,.049,.018], [.065,.115,.092,.032], [.088,.062,.097,.024], [.097,.013,.081,0]),
    strand(front, [.03,.132,.06,.01], [.063,.113,.099,.033], [.104,.063,.085,.019], [.129,.058,.062,.008], [.146,.074,.05,0]),
    strand([0,.7,-1], [.006,.148,-.008,.01], [-.023,.151,-.069,.032], [-.059,.133,-.092,.023], [-.088,.147,-.123,0]),
    strand([0,.65,-1], [.014,.138,-.026,.03], [.033,.135,-.081,.04], [-.006,.107,-.116,.025], [-.062,.107,-.139,0]),
    strand([0,0,-1], [-.015,.131,-.057,.02], [-.035,.1,-.111,.045], [-.028,.068,-.137,.021], [.013,.03,-.14,0]),
    strand(crown, [.014,.134,.007,.02], [.042,.155,.042,.024], [.081,.149,.06,.009], [.108,.155,.057,0]),
    strand(front, [.017,.137,.01,.01], [.006,.169,.013,.017], [-.022,.19,.012,.009], [-.047,.191,.014,0]),
    strand(front, [.009,.141,.012,.015], [-.041,.168,.008,.016], [-.072,.174,.004,.008], [-.092,.195,.002,0]),
    strand(front, [.021,.148,.047,.016], [-.038,.147,.068,.028], [-.093,.111,.079,.021], [-.129,.106,.071,.009], [-.145,.119,.067,0]),
    strand(front, [.014,.134,-.044,.01], [-.071,.147,-.041,.026], [-.124,.111,-.035,.014], [-.15,.13,-.038,0]),
    strand(front, [.006,.086,-.082,.01], [-.074,.128,-.075,.021], [-.112,.099,-.088,.022], [-.14,.096,-.092,0]),
  );
  for (const s of [-1,1]) {
    const side = [s,.1,0];
    locks.push(
      strand([s*.5,0,-1], [s*.067,.107,-.085,.02], [s*.091,.09,-.12,.017], [s*.127,.072,-.14,.01], [s*.141,.083,-.149,0]),
      strand([s*.7,.1,-1], [s*.079,.06,-.075,.02], [s*.086,.015,-.104,.025], [s*.108,-.031,-.125,.013], [s*.133,-.046,-.13,0]),
      strand(side, [s*.028,.117,-.037,.01], [s*.084,.124,-.041,.033], [s*.127,.106,-.063,.016], [s*.137,.117,-.101,0]),
      strand(side, [s*.034,.117,-.066,.018], [s*.085,.101,-.092,.031], [s*.107,.067,-.108,.018], [s*.119,.064,-.145,.009], [s*.116,.074,-.161,0]),
      strand(side, [s*.042,.07,-.061,.027], [s*.088,.066,-.104,.031], [s*.116,.012,-.111,.02], [s*.123,.007,-.145,.009], [s*.127,.019,-.158,0]),
      strand(side, [s*.06,.119,.029,.03], [s*.107,.071,.052,.037], [s*.097,.018,.049,.02], [s*.104,-.031,.027,0]),
      strand(side, [s*.049,.131,0,.035], [s*.108,.083,.018,.04], [s*.121,.056,.021,.023], [s*.143,.048,.014,.012], [s*.155,.056,.01,0]),
      strand(side, [s*.082,.105,.035,.009], [s*.128,.061,.05,.016], [s*.131,.018,.062,0]),
      strand(side, [s*.065,.122,-.045,.021], [s*.117,.072,-.033,.043], [s*.132,.055,-.056,.021], [s*.149,.043,-.063,.01], [s*.161,.054,-.084,0]),
      strand(side, [s*.083,.077,-.081,.045], [s*.106,.022,-.068,.032], [s*.12,-.019,-.072,.021], [s*.145,-.033,-.081,0]),
      strand(side, [s*.078,.038,-.076,.036], [s*.096,-.006,-.063,.035], [s*.086,-.036,-.046,.021], [s*.103,-.067,-.052,0]),
      strand([s*.6,0,-1], [s*.024,.119,-.06,.047], [s*.074,.048,-.109,.04], [s*.088,.003,-.087,.032], [s*.079,-.071,-.071,0]),
      strand([0,0,-1], [s*.008,.094,-.111,.046], [s*.039,.029,-.126,.043], [s*.032,-.052,-.099,.024], [s*.045,-.096,-.066,0]),
    );
  }
  // All locks share one mesh and one outline pass.
  locks.forEach((lock, i) => {
    const uv = lock.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j,(uv.getX(j) + i % 4) / 4);
  });
  const fringe = createOutlinedMesh(mergeGeometries(locks),hairPaint(hair),fine);
  fringe.children[0].name = 'locks';
  head.add(fringe);
}

// Build the hairline and accessories in head space. The silhouettes have
// volume all the way around so the reverse of a kick still identifies P1.
function buildStaffHair(head, look, palette, hair, skin, fine, ink) {
  const style = look.hairdo;
  const { add, orb, cord } = details(head, fine);
  const gold = fabric('#edac4c', null, palette);
  const silver = fabric('#d7c2ad', null, palette);
  const black = fabric('#251e26', null, palette);
  const accent = fabric('#e47727', null, palette);
  const back = style === 'bob' || style === 'fringe';
  const curl = style === 'curls';
  const bald = style === 'receding';
  const locks = [];
  const ball = (mat, p, size, turn) => orb(mat,p,size,turn,null);
  // A higher front hairline exposes the brows, while the sides tuck
  // behind the ears. On the director the crown is exposed.
  const cap = loft([
    [-.033,.102,.118,-.015],[.016,.113,.124,-.013],[.075,.111,.115,-.011],
    [.123,.085,.088,-.017],[.151,.04,.044,-.02],[.157,.002,.002,-.02],
  ], 28, (p, a, i) => {
    p.y += (.105 * Math.cos(a) + .006 * Math.sin(5*a)) * Math.max(0,1-i/3);
    if (bald) p.z -= .089;
  });
  add(cap, hair, [0,0,0], null, ink);
  if (bald) ball(skin,[0,.054,-.009],[.098,.09,.103]);
  if (back) ball(hair,[0,.026,-.064],[.14,.139,.106]);
  for (const s of [-1,1]) {
    for (let i=0; i<6; i++) {
      const offset = .019 * i;
      const x = (.08 + (back ? .026 : 0)) * s;
      const bottom = back ? -.062 + i*.004 : .007 + i*.006;
      locks.push(strand([s,.12,0],
        [s*.014,.143,.006-offset*.67,.01],
        [x*.83,.113,.071-offset,.033],
        [x*1.18,.048,.051-offset,.036],
        [x*(back?1.31:1.12),bottom,.026-offset,.025],
        [x*(back?1.36:1.05),bottom-.018,-.011-offset,0]));
    }
    if (look.hoops) add(new THREE.TorusGeometry(.021,.0032,6,18),gold,
      [s*.114,-.047,-.003],[0,s*.68,0],null);
    if (look.pearl) ball(silver,[s*.113,-.025,.009],[.012,.012,.012]);
    if (look.moustache || look.beard) {
      const whisker = strand([0,0,1], [0,-.039,.113,.005],[.022*s,-.043,.114,.011],
        [.052*s,-.047,.099,.009],[.074*s,-.034,.075,0]);
      add(whisker,hair,[0,0,0],null,null);
    }
    if (look.beard) {
      for (let i = 0; i < 6; i++) {
        const x = (.013 + .013*i)*s;
        locks.push(strand([0,0,1],[x,-.056+i*.005,.069,.002],
          [x,-.083+i*.004,.103-i*.005,.018],[x*.83,-.114+i*.006,.09-i*.005,.016],
          [x*.73,-.142+i*.008,.071,0]));
      }
    }
  }
  if (style === 'fringe') {
    for (let i=-5; i<=5; i++) {
      const x = i * .017;
      const z = .121 - 4*x*x;
      locks.push(strand([0,.18,1],[0,.15,.005,.002],[x*.68,.121,z*.81,.022],
        [x,.075,z,.019],[x+.004,.046+.004*Math.sin(i),z,.015],[x+.006,.042,z,0]));
    }
    for (const s of [-1,1]) add(strand([s*.8,0,1],
      [.053*s,.126,.052,.007],[.094*s,.072,.078,.014],
      [.109*s,-.001,.067,.015],[.141*s,-.071,.037,0]),accent,[0,0,0],null,null);
  } else if (!bald && !curl) {
    const sweep = ['swept','quiff','wave'].includes(style);
    for (let i=0; i<7; i++) {
      const a = i * .012, split = i < 5 ? -1 : 1;
      const strandGeo = strand([0,.3,1],
        [.026,.085,.097-a,.003],[.016+.042*split,.129+(sweep ? .039 : 0),.086-a,.026],
        [.091*split,.111+.024*Math.sin(i),.043-a,.029],
        [.115*split,.074,.008-a,.024],[.123*split,.056,-.068-a,0]);
      if (i === 0 && ['bun','swept','wave'].includes(style)) add(strandGeo, silver,[0,0,0],null,null);
      else locks.push(strandGeo);
    }
    if (style === 'wave' || style === 'part') {
      locks.push(strand([0,0,1],[.01,.14,.039,.006],[-.034,.132,.105,.039],
        [-.055,.08,.111,.023],[-.098,.07,.094,.012],[-.114,.082,.086,0]));
      locks.push(strand([0,0,1],[.027,.115,.053,.01],[.058,.098,.102,.029],
        [.081,.048,.099,.016],[.064,.028,.114,0]));
    }
  }
  if (style === 'bun') {
    ball(hair,[0,.139,-.113],[.083,.079,.085]);
    cord(silver,.005,[[-.06,.119,-.077],[0,.167,-.059],[.062,.119,-.076]]);
  }
  if (style === 'braid') {
    // Two alternating rows of overlapping plaits and a tied brush tip.
    for (let i=0; i<10; i++) {
      const u = i/9, sign = i%2 ? 1 : -1;
      const r = .045-.017*u;
      ball(hair,[.012*sign,.042-.17*u+.03*Math.sin(6*u),-.112-.344*u],
        [r,r,r*1.38],[.22,.48*sign,.3]);
    }
    ball(gold,[0,-.148,-.47],[.029,.028,.017]);
    locks.push(strand([1,0,0],[0,-.13,-.45,.01],[0,-.162,-.487,.024],
      [0,-.211,-.523,.038],[0,-.266,-.498,0]));
  }
  if (curl || style === 'ponytail') {
    const pony = !curl;
    const curls = [];
    for (let i=0; i<32; i++) {
      const a = i*2.4, r = .044 + .012*Math.sin(i*1.6);
      const x = Math.cos(a)*(pony ? .086 : .115);
      const y = (pony ? .124 : .048) + Math.sin(a)*.095;
      const z = (pony ? -.185 : -.018) + .074*Math.sin(7*i) - (pony ? i*.002 : 0);
      curls.push(new THREE.SphereGeometry(r,10,8).scale(1,1.17,1.11).translate(x,y,z));
      if (i%3 === 0) locks.push(strand([0,0,1],[x,y,z,.002],[x+.03,y-.04,z+.026,.017],
        [x-.015,y-.08,z+.01,.012],[x+.022,y-.104,z+.019,0]));
    }
    add(mergeGeometries(curls),hair,[0,0,0]);
  }
  if (look.headset) {
    cord(black,.012,[[-.12,0,0],[-.1,.111,-.022],[0,.163,-.011],[.1,.111,-.022],[.12,0,0]]);
    for (const s of [-1,1]) {
      ball(black,[s*.116,0,0],[.034,.047,.043]);
      ball(accent,[s*.147,0,0],[.006,.018,.015]);
    }
    cord(black,.004,[[-.135,-.013,.012],[-.104,-.046,.077],[-.044,-.058,.117]]);
    ball(black,[-.041,-.058,.119],[.019,.008,.009]);
  }
  locks.forEach((lock,i) => {
    const uv = lock.attributes.uv;
    for (let j=0; j<uv.count; j++) uv.setX(j,(uv.getX(j)+i%4)/4);
  });
  add(mergeGeometries(locks), hairPaint(hair),[0,0,0]).name = 'hair-' + style;
}

// Lens rims have a thick top rail with a lighter lower edge.
function frameGeometry() {
  const points = [];
  const round = v => Math.sign(v)*Math.abs(v)**.56;
  for (let i=0; i<40; i++) {
    const a = i*Math.PI/20;
    const y = round(Math.sin(a));
    points.push(new THREE.Vector3(round(Math.cos(a))*(.038+.004*y), .022*y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(points,true);
  const tube = new THREE.TubeGeometry(curve,40,.0032,6,true);
  const pos = tube.attributes.position;
  for (let i=0;i<pos.count;i++) {
    const center = curve.getPointAt(Math.floor(i/7)/40);
    const point = new THREE.Vector3().fromBufferAttribute(pos,i);
    point.sub(center).multiplyScalar(.93+14*center.y).add(center);
    pos.setXYZ(i,point.x,point.y,point.z);
  }
  return tube;
}

export function buildHead(rig, palette, { skin, hair, fine, ink, look }) {
  // The painted portrait tilts forward slightly above the upright neck.
  const head = new THREE.Group();
  head.rotation.x = .16;
  head.position.set(0, -.037, .043);
  head.scale.set(1.105,1.1,1.1);
  if (look) head.scale.x *= Math.sqrt(look.width);
  rig.bones.head.add(head);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const faceMat = createSlamDunkMaterial({
    color: palette.skin, shadowColor: palette.skinShadow, deepShadowColor: palette.skinDeep,
    threshold: 0.03, inkColor: palette.ink, hatchStrength: 0.13, map: texture,
  });
  const length = rig.rest.head.y - rig.rest.neck.y;
  const neck = loft([
    [-length - .023,.06,.053],[-length * .87,.049,.049,-.007],
    [-length * .61,.049,.052,-.008],[-.056,.063,.067,-.009],
  ],20);
  const neckMat = createSlamDunkMaterial({
    color:palette.skinShadow, shadowColor:palette.skinDeep, deepShadowColor:'#452322',
    inkColor:palette.ink, threshold:.6,
  });
  rig.skin(neck, neckMat, fine, 'head', y => {
    const t = THREE.MathUtils.smoothstep(y, -length, -.056);
    return [['chest', (1 - t) ** 2], ['neck', 2 * t * (1 - t)], ['head', t * t]];
  });

  const rows = [
    [-.115,.005,.005,.067],[-.114,.022,.016,.066],[-.103,.041,.035,.059],
    [-.083,.062,.05,.05],[-.066,.076,.071,.03],[-.045,.088,.085,.013],
    [-.033,.094,.099,.003],[-.025,.095,.102,.001],[-.015,.096,.105,-.003],
    [.012,.097,.106,-.004],[.05,.096,.105,-.007],[.092,.073,.076,-.01],[.12,.002,.002],
  ];
  const nose = [0,0,0,.001,.003,.001,.005,.022,.014,.004];
  const face = loft(rows,64,(p,a,row) => {
    if (Math.cos(a)>0) {
      p.z += .012*Math.sin(a*2)**2*Math.min(1,row/5);
      p.y += .013 * Math.abs(Math.sin(a)) * Math.max(0,1-Math.abs(row-3)/3);
    }
    if (Math.abs(a)<.18) p.z += (nose[row]||0) * (1-Math.abs(a)/.18);
  });
  const uv = face.attributes.uv;
  for (let i=0;i<uv.count;i++) {
    uv.setX(i, (uv.getX(i)-.5)*2.04+.5);
    uv.setY(i, (uv.getY(i)-.5)*.94+.5);
  }
  head.add(createOutlinedMesh(face,faceMat,fine));
  const neutral = face.attributes.position.clone();
  if (look) buildStaffHair(head,look,palette,hair,skin,fine,ink);
  else buildHair(head,hair,fine,ink);

  const glasses = new THREE.Group();
  const frame = new THREE.MeshBasicMaterial({ color:palette.ink });
  const glint = new THREE.MeshBasicMaterial({ color:'#ffd596' });
  const earShade = new THREE.MeshBasicMaterial({color:palette.skinDeep});
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(.025,.007,.007),frame);
  bridge.position.y=.004;
  glasses.add(bridge);
  const rimShape = frameGeometry();
  for (const side of [-1,1]) {
    const ear = createOutlinedMesh(new THREE.SphereGeometry(.024,16,12),skin,fine);
    ear.scale.set(.73,1.13,.78);
    ear.rotation.z = -.33*side;
    ear.position.set(side*.098,-.011,-.008);
    const fold = new THREE.Mesh(new THREE.SphereGeometry(.01,12,8),earShade);
    fold.scale.set(.35,1.1,.85);
    fold.position.set(side*.019,-.002,.009);
    ear.add(fold);
    head.add(ear);

    const rim = new THREE.Mesh(rimShape,frame);
    rim.position.set(side*.045,0,0);
    rim.rotation.y = side*.33;
    rim.rotation.z = side*.07;
    const shine = new THREE.Mesh(new THREE.BoxGeometry(.019,.0026,.001),glint);
    shine.position.set(side*.025,.022,.0044);
    rim.add(shine);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(.007,.008,.115),frame);
    temple.position.set(side*.093,.015,-.068);
    temple.rotation.y = -side*.201;
    glasses.add(rim,temple);
  }
  glasses.visible = !look || !!look.glasses;
  if (look?.pinstripe || look?.cardigan) {
    frame.color.set('#bb894b');
    glasses.scale.y = .78;
  }
  head.add(glasses);
  let currentFace;
  return (expression,blink,pop=0) => {
    glasses.position.set(0, .004+pop*.16, .111+pop*.14);
    glasses.rotation.set(-pop*.38, 0, pop*.14);
    const key = expression+blink;
    if (key !== currentFace) {
      drawFace(canvas,expression,blink,palette,look);
      texture.needsUpdate = true;
      // Let an open mouth change the chin contour as the face turns away.
      const open = expression === 'yell' || expression === 'impact';
      const pos = face.attributes.position;
      for (let i=0; i<pos.count; i++) {
        const y = neutral.getY(i);
        const lower = open ? Math.max(0,(-.052-y)/.066) : 0;
        pos.setY(i,y-.011*lower);
        pos.setZ(i,neutral.getZ(i)-.003*lower);
      }
      pos.needsUpdate = true;
      currentFace = key;
    }
  };
}
