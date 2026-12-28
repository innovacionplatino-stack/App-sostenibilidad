from pathlib import Path
import gzip,base64
p=Path('dist')
s=(p/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(p/'style.css').read_text()+'</style>')
for n in ['icons','banco','method','console','workspace','guidance','carbon','progress','report','app']:
 f=p/(n+'.js')
 s=s.replace('<script src="'+n+'.js"></script>','<script>'+(f.read_text() if f.exists() else 'const bank=[]')+'</script>')
s=s.replace('</body>','<!--\n'+(p/'Lucide-LICENSE.txt').read_text()+'\n--></body>')
Path('../ESG4000_Inicio.html').write_text(s)
s=s.replace('<body>','<body><script>window.ESG_SERVER=true</script>')
Path('app.html').write_text(s)
