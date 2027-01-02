import json,os,urllib.request as u
A='/home/claude/whatif/assets/ph/'
def J(n): return json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers={'User-Agent':'zakvid/1.0'})))
def g(url,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(u.urlopen(u.Request(url,headers={'User-Agent':'zakvid/1.0'})).read())
for n in ['leafy_grass','sparse_grass','garage_floor','painted_concrete','asphalt_pit_lane','gravel_floor_03','corrugated_iron_02']:
    try:
        d=J(n)
        for k,s in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
            if k in d: g(d[k]['1k']['jpg']['url'],A+n+'_'+s+'.jpg')
        print(n)
    except Exception as e: print(n,e)
for n in ['metal_tool_chest','tool_cart','mounted_fluorescent_lights','tree_small_02','island_tree_02','jacaranda_tree','island_tree_01']:
    try:
        q=J(n)['gltf']['1k']['gltf']; g(q['url'],A+n+'/m.gltf'); z=0
        for k,v in q['include'].items(): g(v['url'],A+n+'/'+k); z+=v.get('size',0)
        print(n,z/1e6)
    except Exception as e: print(n,e)
for n in ['kloofendal_48d_partly_cloudy_puresky']: g(J(n)['hdri']['2k']['hdr']['url'],A+n+'.hdr'); print(n)
