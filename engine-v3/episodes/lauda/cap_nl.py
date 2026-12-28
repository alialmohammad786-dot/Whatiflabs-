s=open('cap_jb.html').read(); a=s.index('const CUT='); b=s.index(';',a); s=s[:a]+'const CUT=49.2'+s[b:]
a=s.index('const C=['); b=s.index('const cl=',a)
C="""const C=[[0,3.4,T('What if you were<br><b>Niki Lauda</b><br>in 1976?')],[3.8,7.9,X('GERMAN GP 1976','You are the <b>world<br>champion</b>. You start 2nd.')],[8.3,13.0,X('NÜRBURGRING','You asked the drivers not<br>to race here. You <b>lost</b><br>the vote.')],
[15.2,21.2,X('LAP 1','Almost everyone starts<br>on <b>wet</b> tyres. But the<br>track is drying.')],[22.6,27.8,X('PIT STOP','You change to <b>dry</b> tyres.')],[29.0,34.2,X('LAP 2','Your new tyres<br>are <b>cold</b>.')],[35.5,40.4,X('LAP 2','The track is 14 miles long.<br>Help is <b>far away</b>.')],[41.6,46.6,X('LAP 2','Bergwerk corner.')],
[CUT+1.0,54.4,X('1 AUGUST 1976','Your car is on <b>fire</b>.<br>Four drivers run<br>to save you.')],[56.8,60.8,X('HOSPITAL','A priest reads you<br>the <b>last rites</b>.')],[61.4,65.9,X('HOSPITAL','But you keep <b>fighting</b>.')],
[67.2,71.9,X('MONZA','<b>42 days</b> later,<br>you race again.')],[73.4,78.6,X('MONZA','Under your helmet are<br><b>bandages</b>.')],[79.6,84.6,X('MONZA','You missed only<br><b>two races</b>.')],[85.6,91.6,X('MONZA','You finish <b>4th</b>.')],
[92.6,96.5,X('','You lost the 1976 title<br>by <b>one point</b>.')],[96.9,100.6,X('','Then you won it again,<br>in <b>1977</b> and <b>1984</b>.')],[101.0,104.5,X('NIKI LAUDA','1949 – 2019')]];
"""
s=s[:a]+C+s[b:]
x="(t>CUT&&t<67.5?760:t>67.5?1405:330)"; assert x in s; s=s.replace(x,"(t>CUT&&t<55?760:t>92?1505:330)")
x="+(t>CUT&&t<67.5)"; assert x in s; s=s.replace(x,"+(t>CUT&&t<55)+(t>92)")
open('cap_nl.html','w').write(s)
