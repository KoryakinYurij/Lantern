from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json,re,subprocess,tempfile,os
root=Path('outputs/Lantern')
for src,dest,prefix in [(Path('.agents/skills'),Path('outputs/Workshop/pstack-codex.zip'),'skills'),(root,Path('outputs/Lantern.zip'),'Lantern')]:
    entries=sorted(p for p in src.rglob('*') if p.is_file())
    if src==root:
        whitelist=set(['studio.cjs','atlas.png','AGENTS.md','.agents/skills/lantern/agents/openai.yaml','.agents/skills/lantern/SKILL.md']+['lib/'+x for x in ('shell.html','physics.js','paint.js','illustrations.js','people.js','landscape.js','stage.js','controls.js','start.js')])
        assert set(p.relative_to(src).as_posix() for p in entries)==whitelist
    else:
        assert len(entries)==33
        for p in entries:assert p.read_bytes()==(Path('work/pstack')/p.relative_to(src)).read_bytes()
    with ZipFile(dest,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
        for p in entries:z.write(p,prefix+'/'+p.relative_to(src).as_posix())
    with ZipFile(dest) as z:
        assert z.testzip() is None
        print(dest,len(z.namelist()),'files',dest.stat().st_size,'bytes')
        if src==root:
            directory=Path(tempfile.mkdtemp(dir='work',prefix='unpack-'))
            z.extractall(directory)
            base=directory/'Lantern'
            for p in entries:assert p.read_bytes()==(base/p.relative_to(src)).read_bytes()
print(base)
report=['PASS Архив Lantern.zip совпадает с перечнем 14 файлов и исходниками', 'PASS В распакованной папке нет сценариев, эталона и журналов']
def run(cmd,success=True):
    p=subprocess.run(['node','studio.cjs',cmd],cwd=base,encoding='utf-8',capture_output=True)
    assert (p.returncode==0)==success,(p.stdout,p.stderr)
    print(cmd,p.stdout[:110],p.stderr[:95])
    return p.stdout if success else p.stderr
assert 'compass' in run('catalog')
assert 'film.json' in run('build',False)
report.append('PASS Каталог доступен до создания сценария')
skill=(base/'.agents/skills/lantern/SKILL.md').read_text(encoding='utf-8')
minimal=json.loads(re.search('```json\\s*(.+?)\\s*```',skill,re.S).group(1))
def write(doc):(base/'film.json').write_text(json.dumps(doc,ensure_ascii=False),encoding='utf-8')
err=json.loads(json.dumps(minimal))
err['shots'][0]['layers'][0]['type']='compas'
write(err)
assert 'shots[0].layers[0].type' in run('check',False)
report.append('PASS Ошибка в имени объекта приводит к подсказке с точным путём')
write(minimal)
for cmd in ['check','build','sheet']:assert 'OK' in run(cmd)
assert 'data-sheet' in (base/'sheet.html').read_text(encoding='utf-8')
report.append('PASS Пример в навыке проходит check, build и sheet в чистой папке')
write({'title':'Сигнал <A>','shots':[{'seconds':3,'layers':[{'type':'eye','light':[0,0,2,1]}]},{'seconds':2,'set':'dawn','layers':[{'type':'phoenix','y':[0,880,2,350]}]}],'captions':[[1,2.1,'Смотри|вверх']]})
assert '5 с' in run('build')
out=(base/'film.html').read_text(encoding='utf-8')
assert '&lt;A&gt;' in out and 'Смотри|вверх' in out
report.append('PASS Другой сценарий из двух сцен с титрами собирается без установки пакетов')
Path('work/unpacked.txt').write_text(str(base),encoding='utf-8')
Path('outputs/Workshop/package-test.txt').write_text('\n'.join(report)+'\n',encoding='utf-8')
