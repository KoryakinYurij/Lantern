$test = (Get-Content -Raw -LiteralPath "$PSScriptRoot/../outputs/sun.html").Replace('render(0);base=performance.now();',@'
running=false;
const params=new URLSearchParams(location.search);
if(params.has('cc'))captions=true;
let moments=params.get('at')?.split(',').map(Number)??[7.1,7.8,8.35,8.95,9.43,10.22,10.8,11.4];
let w=Number(params.get('w')||360),cols=Number(params.get('cols')||4);
let tiles=document.createElement('div');
tiles.style='display:grid;grid-template-columns:repeat('+cols+','+w+'px)';
document.body.append(tiles);
for(let time of moments){
  render(time-start);
  let frame=document.createElement('canvas');
  frame.width=w;frame.height=w*16/9;frame.style.position='static';frame.getContext('2d').drawImage(sheet,0,0,w,w*16/9);
  tiles.append(frame);
}
player.style.display='none';
'@)
Set-Content -LiteralPath "$PSScriptRoot/view.html" -Value $test -Encoding utf8NoBOM
