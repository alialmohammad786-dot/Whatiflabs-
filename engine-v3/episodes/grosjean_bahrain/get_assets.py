import json,os,urllib.request as u,sys
A='/home/claude/whatif/assets/ph/'
def J(n): return json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers={'User-Agent':'zakvid/1.0'})))
def g(url,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(u.urlopen(u.Request(url,headers={'User-Agent':'zakvid/1.0'})).read())
tot=0
for n in ['asphalt_track','sandy_gravel','sand_01','burned_ground_01','metal_plate','fabric_leather_02','scuba_suede','concrete_wall_006','asphalt_04','red_laterite_soil_stones']:
    try:
        d=J(n)
        for k,s in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
            if k in d: g(d[k]['1k']['jpg']['url'],A+n+'_'+s+'.jpg')
        print(n,[k for k in d][:12])
    except Exception as e: print(n,e)
for n in ['flood_lights','korean_fire_extinguisher_01','modular_chainlink_fence','concrete_road_barrier_02']:
    q=J(n)['gltf']['1k']['gltf']; g(q['url'],A+n+'/m.gltf')
    for k,v in q['include'].items(): g(v['url'],A+n+'/'+k)
    print(n)
for n in ['qwantani_dusk_2_puresky','moonless_golf','qwantani_night_puresky']:
    g(J(n)['hdri']['1k']['hdr']['url'],A+n+'.hdr'); print(n)
