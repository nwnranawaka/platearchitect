#!/bin/bash
# photolog vision retest (single call: server + test)
cd /home/z/my-project
if ! curl -s -o /dev/null -m 2 http://localhost:3000/; then
  nohup node node_modules/.bin/next dev -p 3000 > dev.log 2>&1 &
  for i in $(seq 1 20); do sleep 2; curl -s -o /dev/null -m 2 http://localhost:3000/ && break; done
fi
PID=$(node -e "const {PrismaClient}=require('@prisma/client');const db=new PrismaClient();db.profile.findFirst({orderBy:{createdAt:'desc'},select:{id:true}}).then(p=>{console.log(p.id);process.exit(0)})")
echo "profile: $PID"
python3 - "$PID" <<'PYEOF'
import json, sys, urllib.request, base64, io
pid = sys.argv[1]
from PIL import Image
im = Image.open('public/cinema/gallery-noon.jpg').convert('RGB')
im.thumbnail((560, 560))
buf = io.BytesIO()
im.save(buf, 'JPEG', quality=70)
b64 = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
req = urllib.request.Request('http://localhost:3000/api/photolog', data=json.dumps({'profileId': pid, 'image': b64}).encode(), headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req, timeout=180)
j = json.loads(r.read())
print('analyzed:', j['analyzed'])
print('summary:', j['log']['aiSummary'])
print('kcal:', j['log']['calories'], 'P:', j['log']['protein'], 'C:', j['log']['carbs'], 'F:', j['log']['fat'])
print('verdict:', j['log']['verdict'])
PYEOF
grep -a "vision failed" dev.log | tail -2
echo DONE
