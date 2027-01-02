# python3 mksrt.py cap_xx.html out/name.srt
import re,sys,html
s=open(sys.argv[1]).read(); b=s[s.index('const C=['):s.index('const cl=x=>')]
t=lambda x:'%02d:%02d:%02d,%03d'%(x//3600,x%3600//60,x%60,round(x%1*1000)%1000)
o=[]
for a,e,k,r in re.findall(r"\[([\d.]+),([\d.]+),([TX])\((.*?)\)\]",b):
    p=re.findall(r"'((?:\\'|[^'])*)'",r); p=[html.unescape(re.sub(r'<[^>]+>','',q.replace('<br>',' ')).replace("\\'","'")) for q in p if q]
    o.append(f"{len(o)+1}\n{t(float(a))} --> {t(float(e))}\n{chr(10).join(p)}\n")
open(sys.argv[2],'w').write('\n'.join(o)); print(len(o))
