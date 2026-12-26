import json,time,io,zipfile,os,base64,hashlib,subprocess,datetime,pathlib
from cryptography.hazmat.primitives.asymmetric import rsa,padding
from cryptography.hazmat.primitives import serialization,hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
sha=lambda b:hashlib.sha256(b).hexdigest()
b64=lambda b:base64.b64encode(b).decode()
un=lambda s:base64.b64decode(s,validate=True)
js=lambda x:json.dumps(x,separators=(',',':')).encode()
def git(*args):
 return subprocess.check_output(['git',*args],stderr=subprocess.DEVNULL)
run=os.environ['GITHUB_RUN_ID']+'-'+os.environ['GITHUB_RUN_ATTEMPT']
branch='phone-wire/'+run
def put(name,obj):
 pathlib.Path(name).write_bytes(js(obj))
 git('add',name)
 git('-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-qm','Synthetic envelope [skip ci]')
 git('push','origin','HEAD:refs/heads/'+branch)
key=rsa.generate_private_key(public_exponent=65537,key_size=3072)
pub=key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
end=time.time()+3600
put('receiver.json',dict(pub=b64(pub),pin=sha(pub),expiresUTC=datetime.datetime.fromtimestamp(end,datetime.timezone.utc).isoformat(),run=run))
def respond(p):
 h=p['h']
 assert len(h)==6 and h[0]=='PK2' and h[2:5]==[1,65536,22823] and len(h[1])==32
 assert all(c in '0123456789abcdef' for c in h[1])
 keys=key.decrypt(un(h[5]),padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
 assert len(keys)==64
 dec=lambda i,s:AESGCM(keys[:32]).decrypt(i.to_bytes(12,'big'),un(s),js([h,i]))
 t,d,parts=json.loads(dec(0,p['meta']))
 assert t=='zip' and d=='993bb68ebb8152affba974bc8bea26273f91675c7cab219246b15493b2f7ea5c' and parts==[d]
 assert [i for i,s in p['rows']]==[1,2]
 data=dec(1,p['rows'][0][1])
 assert len(data)==22823 and sha(data)==d and dec(2,p['rows'][1][1])==data.ljust(65536,b'\0')
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  assert len(z.infolist())==1 and z.testzip() is None
  item=z.infolist()[0]
  video=z.read(item)
  assert item.CRC==0x6b00744c and sha(video)=='d26f69af44b33b3922e3cbe04f2e307573a635f235c4a153c465bfb0a48ea84d'
 iv=os.urandom(12)
 body=AESGCM(keys[32:]).encrypt(iv,js(['mp4',sha(video),b64(video)]),js(['PK2-RETURN',h[1],d]))
 return dict(id=h[1],iv=b64(iv),body=b64(body))
while time.time()<end:
 time.sleep(12)
 try:
  git('fetch','--quiet','origin','refs/heads/'+branch)
  if git('rev-parse','HEAD')==git('rev-parse','FETCH_HEAD'):continue
  git('merge','--ff-only','FETCH_HEAD')
  data=git('show','HEAD:request.json')
  assert len(data)<128000
  result=respond(json.loads(data))
 except Exception:continue
 put('reply.json',result)
 print('Verified synthetic ZIP, CRC, MP4 and encrypted return.')
 break
else:print('Session expired without accepted input.')
