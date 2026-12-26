import json, base64, glob, io, os
from PIL import Image
out = {}
for f in glob.glob('raw/covers/*.jpg'):
    im = Image.open(f).convert('RGB'); im = im.resize((300, round(im.height * 300 / im.width)), Image.LANCZOS) if im.width <= im.height else im.crop(((im.width - im.height * 2 // 3) // 2, 0, (im.width + im.height * 2 // 3) // 2, im.height)).resize((300, 450), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=78, progressive=True); out[os.path.basename(f)[:-4]] = base64.b64encode(b.getvalue()).decode()
json.dump(out, open('public/sample/covers.json', 'w')); print(len(out), os.path.getsize('public/sample/covers.json') // 1024, 'KB')
