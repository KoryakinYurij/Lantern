const fs=require('node:fs');
const src=f=>fs.readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','');
const put=(f,s)=>fs.writeFileSync(__dirname+'/../outputs/Lantern/lib/'+f,s.trim()+'\n');
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
put('paint.js',src('paint.js').replace(/let seed=[^\n]+\nconst rand=[^\n]+/,'const rand=rng(film.seed);').replace('Math.ceil(sheet.clientHeight*devicePixelRatio/640)/2','Math.ceil(sheet.clientHeight*devicePixelRatio/640)/2'));
let art=src('sun.js');
let bg=art.split('function symbols')[0].replace('function sun(t,k)','function sun(t,blaze)').replace('at(361,347);','save();').replace(/  const blaze=.*\n/,'');
let flight=src('flight.js').split('function firstScene')[0].replace(/function swallow\(t\)\{[^]*?at\(x,y,-.15,.85\);/,'function swallow(t){\n  at(0,9*sin(15*t),-.15,.85);');
let light=src('glow.js');
let props=bg+flight+src('table.js')+src('hands.js').split('function palms')[0]+
'\nfunction goldenKey(){\n'+between(art,"    path('M17 -5",";rest();rest();")+';\n}\nfunction flame(t){\n  g.translate(0,82);\n'+between(art,'    const s=6*sin(8*t)','    rest();rest();')+'}\nfunction phoenix(){\n'+between(art,'    const fill=',";rest();rest();")+';\n}\n'+
'function crystal(heat){\n  save();\n'+between(light,'  fade(.16+', 'function burst')+
'function burst(t,flash){\n  save();\n'+between(light,'  fade(flash);','function secondScene').replace(/const f=smooth[\s\S]*?const rays=/,'const f=clamp(flash*1.6),a=flash;\n  const rays=');
put('illustrations.js',props);
let raw=src('figures.js');
let a=raw.split('\n'),legs=a.slice(3,6),boots=a[6].split("path('")[1].split("',black")[0].split(' M'),stitch=a[7].split("line('")[1].split("','#222218")[0].split('M').slice(1);
let trousers=legs.map((l,i)=>'function feet'+i+'(){\n'+l+"\n  path('M"+boots.slice(i*2,i*2+2).join(' M').replace(/^M/,'')+"',black,ink,4);\n  line('M"+stitch.slice(i*2,i*2+2).join('M')+"','#222218',3);\n}").join('\n');
let cast=a.slice(0,2).join('\n')+'\n'+trousers+'\n'+between(raw,'function faceLeft','function wind(')+between(raw,'function leftCloak','function people');
cast=cast.replace(/function leftCloak\(t,d\)\{[^]*?const q=/,'function leftCloak(t,d,motion,dye){\n  const [mid,hem,ripple]=motion, a=-hem, b=-mid;\n  const q=')
.replace('z=sin(9*t)','z=ripple')
.replaceAll(/function person(Left|Middle|Right)\(t\)\{\n  const d=[^\n]*/g,'function person$1(t,d,motion,dye){')
.replace('leftCloak(t,d);','leftCloak(t,d,motion,dye);')
.replace(/function redCloak\(t\)\{\n  const w=[^\n]+/,'function redCloak(t,start,motion,dye){\n  const [mid,w,s]=motion;')
.replace('redCloak(t);','redCloak(t,d,motion,dye);')
.replace(/function whiteCloak\(t\)\{\n  const w=[^\n]+/,'function whiteCloak(t,start,motion,dye){\n  const [mid,w,v]=motion;')
.replace('whiteCloak(t);','whiteCloak(t,d,motion,dye);')
.replaceAll("linear(120,774,249,752,'#b95d29','#d17f3b','#be6829')","linear(120,774,249,752,dye[0],dye[1],dye[2])")
.replaceAll("linear(127,744,171,740,'#ac5528','#cd7637','#c47532')","linear(127,744,171,740,...dye)")
.replaceAll("'#b85c26'","dye[0]").replaceAll("'#bf6b2e'","dye[2]").replaceAll("'#c77832'","dye[1]")
.replaceAll("linear(309,0,448,0,'#812014','#982819','#982419','#8b2115')",'linear(309,0,448,0,...dye)')
.replaceAll(',crimson,ink',',dye[1],ink')
.replaceAll("'#e4d8ac'","dye[0]").replaceAll(',pale,',',dye[1],')
.replaceAll("linear(508,784,619,765,'#e8d9ae','#faf0d0','#f8eaca')",'linear(508,784,619,765,...dye)')
.replaceAll("'#4e130b'","'#280d0caa'").replaceAll("'#64260d'","'#34170dcc'").replaceAll("'#716343'","'#24180699'");
put('people.js',cast);
let html=src('scene.html').replace(/<title>.*?<\/title>/,'<title>@TITLE@</title>').replace('Трое под солнцем. Анимация.','Анимация.').replace(/<canvas.*<\/canvas>/,'<canvas id="scene" role="img" aria-label="@TITLE@"></canvas>').replaceAll('Звук оригинала','Звук').replaceAll('Английские субтитры','Субтитры').replace('max="254"','max="1"').replace('src="data:audio/mpeg;base64,@AUDIO@"','@AUDIO@').replace('M — звук, C — субтитры, R — сначала.', 'R — сначала, S — раскадровка.').replace('</style>',`
body.grid{overflow:auto;align-items:start;background:#191612}
body.grid main{display:none}
#proof{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,40vw),1fr));gap:10px;width:min(96vw,1100px);padding:14px 0}
#proof canvas{position:static;height:auto}
#proof button{font:13px system-ui;display:block;width:100%;height:auto;overflow:hidden;padding:0 0 6px;background:#28231e}
#proof small{display:block;padding-top:6px;letter-spacing:1px}
</style>`);
put('shell.html',html);
let ui=src('player.js').split('function showBar()')[1].split('render(0);base=performance.now();')[0];
put('controls.js','function showBar()'+ui.replace("if(running&&!document.hidden","if(running&&!document.hidden").replace("function sound(){","function sound(){if(!film.audio)return;").replace("function titles(){","function titles(){if(!film.captions)return;").replace("if(e.ctrlKey||","if(document.body.classList.contains('grid')){if(['Escape','KeyS'].includes(e.code))closeGrid(pos);return}\n  if(e.ctrlKey||").replace("case 'KeyC':","case 'KeyS':showGrid();break;\n    case 'KeyC':").replace('pos+(running ? .5 : 1/30)','pos+(running ? .5 : 1/30)').replace('pos=max(0,(now-base)/1000);','pos=max(0,(now-base)/1000);'));

