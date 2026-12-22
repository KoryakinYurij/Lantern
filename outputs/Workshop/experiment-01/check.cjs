// Run from the project root. Compare against frozen input bytes without evaluating agent code.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../../experiments/01');
const fixture=f=>path.join(root,f);
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(fixture(f))).digest('hex');
const arms=['A','B','C'];
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'inputs.json'),'utf8'));
const errors=[];
for(const [f,digest] of Object.entries(expected)){
 const file=fixture(f);
 if(!fs.existsSync(file)||!fs.lstatSync(file).isFile()||sha(f)!==digest)errors.push('Missing or changed: '+f)
}
for(const name of ['lantern.js','player.html','build.cjs','API.md']){
 assert.equal(expected['B/'+name],expected['C/'+name],name);
}
for(const id of arms){
 assert.equal(sha(id+'/TASK.md'),sha('A/TASK.md'));
 const folder=fixture(id);
 const added=fs.readdirSync(folder,{recursive:true}).map(f=>id+'/'+f.replaceAll('\\','/')).filter(f=>!Object.hasOwn(expected,f)&&fs.lstatSync(fixture(f)).isFile());
 const film=fixture(id+'/film.html');
 const status=fs.existsSync(film)?'film.html present':'no film yet';
 console.log(id+' · '+status+' · extra files: '+(added.join(', ')||'none'));
 if(process.argv.includes('--clean')&&added.length)errors.push('Extra files in '+id);
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
else console.log('PASS · same assignment A/B/C, same engine B/C, all frozen inputs intact');
