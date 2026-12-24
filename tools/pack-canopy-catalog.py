"""Pack 24 actual model renders in catalogue order, 6 columns × 4 rows."""
import sys,json,os
from PIL import Image
src,folder,out=sys.argv[1:]
keys=list(json.load(open(src))['models'])
assert len(keys)==24
atlas=Image.new('RGB',(256*6,192*4))
for i,k in enumerate(keys):
    im=Image.open(os.path.join(folder,k+'.png')).convert('RGB')
    assert im.size==(256,192)
    atlas.paste(im,(i%6*256,i//6*192))
atlas.save(out,quality=84)
