import base64,hashlib,json,os,pathlib,secrets,subprocess,tempfile,time,math
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag
ROOT=pathlib.Path('pack64-v203-r6')
BRANCH='verify/pack64-v203-r6-synthetic-20261226'
def sha(b): return hashlib.sha256(b).hexdigest()
def js(o): return json.dumps(o,separators=(',',':'),ensure_ascii=False).encode('utf-8')
def b64(b): return base64.b64encode(b).decode('ascii')
def git(*a): return subprocess.check_output(['git',*a],stderr=subprocess.DEVNULL)
def publish(name,files):
    for k,v in files.items(): (ROOT/k).write_bytes(v)
    git('add',*[str(ROOT/k) for k in files])
    git('-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-qm',name+' [skip ci]')
    git('push','origin','HEAD:refs/heads/'+BRANCH)
    return git('rev-parse','HEAD').decode().strip()
def run(*a): return subprocess.check_output(list(a),stderr=subprocess.PIPE)
def check_frames(path):
    out=run('ffmpeg','-v','error','-xerror','-err_detect','explode','-i',str(path),'-map','0:v:0','-an','-f','framemd5','-')
    rows=[l for l in out.decode().splitlines() if l and not l.startswith('#')]
    pts=[int(l.split(',')[2].strip()) for l in rows]
    probe=json.loads(run('ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames,codec_name,width,height','-of','json',str(path)))['streams'][0]
    assert len(rows)==48 and len(set(pts))==48 and int(probe['nb_read_frames'])==48
    return {'frames':len(rows),'unique_pts':len(set(pts)),'framemd5_sha256':sha(out),'codec':probe['codec_name'],'width':probe['width'],'height':probe['height'],'ffmpeg_xerror':'PASS','ffprobe_count':int(probe['nb_read_frames'])}
def main():
    sid=secrets.token_hex(16)
    with tempfile.TemporaryDirectory() as td:
        src=pathlib.Path(td)/'new-synthetic.mp4'
        run('ffmpeg','-v','error','-f','lavfi','-i','testsrc2=size=160x96:rate=24','-frames:v','48','-an','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-movflags','+faststart',str(src))
        initial=check_frames(src)
        video=src.read_bytes()
        expected={'bytes':len(video),'sha256':sha(video),'decode':initial}
        aad=js(['PACK64-R6-SYNTHETIC',sid,expected['sha256']])
        # Fresh CSPRNG key; never written to disk, outputs, repository or logs.
        aes=AESGCM(AESGCM.generate_key(bit_length=256))
        iv=os.urandom(12)
        body=aes.encrypt(iv,js(['mp4',expected['sha256'],b64(video)]),aad)
        env=js({'id':sid,'iv':b64(iv),'body':b64(body)})
        m={'session':sid,'scope':'new isolated synthetic test; no historic media','file':{'bytes':len(env),'sha256':sha(env)},'cipher_body':{'bytes':len(body),'sha256':sha(body)},'video':expected,'count':5,'parts':[]}
        n=math.ceil(len(env)/5)
        parts=[]
        for j in range(5):
            p=env[j*n:(j+1)*n]
            assert p
            q={'index':j+1,'offset':j*n,'bytes':len(p),'sha256':sha(p)}
            m['parts'].append(q.copy());q['text']=p.decode('ascii');parts.append(q)
        # Erase original video file before independent transfer. No original reply is committed.
        src.unlink()
        del video,env,body
        pin=publish('R6 persist five encrypted parts',{'checkpoint.json':js({'manifest':m,'verified':parts[:2],'missing':[3,4,5]}),'remaining.json':js({'parts':parts[2:]})})
        del parts
        ticket={'version':'R6-synthetic','ref':pin,'branch':BRANCH,'checkpoint':'pack64-v203-r6/checkpoint.json','remaining':'pack64-v203-r6/remaining.json','return_path':'pack64-v203-r6/recovered-envelope.json','expected':m,'key_retention':'live isolated runner memory, maximum 7 minutes; no secret persistence or export; fail closed on timeout','expires_unix':int(time.time()+420),'fresh_chat_required_for_cross_chat_claim':True}
        publish('R6 recovery ticket',{'fresh-chat-ticket.json':js(ticket)})
        print('READY: encrypted five-part transfer ticket published; awaiting independent recovery',flush=True)
        end=time.monotonic()+420
        while time.monotonic()<end:
            time.sleep(4)
            try:
                git('fetch','--quiet','origin','refs/heads/'+BRANCH)
                git('merge','--ff-only','FETCH_HEAD')
                raw=git('show','HEAD:'+ticket['return_path'])
            except subprocess.CalledProcessError: continue
            # Exact restored envelope must come from the independent GitHub return.
            assert len(raw)==m['file']['bytes'] and sha(raw)==m['file']['sha256']
            e=json.loads(raw);assert e['id']==sid
            c=base64.b64decode(e['body'],validate=True)
            assert len(c)==m['cipher_body']['bytes'] and sha(c)==m['cipher_body']['sha256']
            received_iv=base64.b64decode(e['iv'],validate=True);assert received_iv==iv
            plain=aes.decrypt(received_iv,c,aad)
            tampered=bytearray(c);tampered[-1]^=1
            try:
                aes.decrypt(received_iv,bytes(tampered),aad)
                raise AssertionError('modified tag accepted')
            except InvalidTag: pass
            typ,hash_,payload=json.loads(plain)
            recovered=base64.b64decode(payload,validate=True)
            assert typ=='mp4' and hash_==expected['sha256']==sha(recovered) and len(recovered)==expected['bytes']
            restored=pathlib.Path(td)/'restored.mp4'
            restored.write_bytes(recovered)
            full=check_frames(restored)
            assert full==initial
            receipt={'status':'PASS','scope':'new synthetic actual authenticated recovery, independent GitHub round-trip; no historical media','session':sid,'checkpoint_commit':pin,'restored_envelope':{'bytes':len(raw),'sha256':sha(raw)},'cipher_body':m['cipher_body'],'aes_gcm':'PASS','modified_tag_rejected':True,'video':{'bytes':len(recovered),'sha256':sha(recovered),'decode':full},'key_retention':'in process until GitHub recovery authentication; key never exported; process terminates after receipt','library_native_mp4':'NOT_RUN','cross_chat':'UNVERIFIED: recovery connector call alone is not a distinct chat'}
            publish('R6 authenticated recovery and decode receipt',{'receipt.json':js(receipt),'restored-synthetic.mp4.b64':b64(recovered).encode('ascii')})
            restored.unlink()
            del aes,plain,recovered
            print('PASS: authenticated reconstructed ciphertext, tampered tag rejected, 48 decoded frames; synthetic return published',flush=True)
            return
        publish('R6 bounded timeout checkpoint',{'receipt.json':js({'status':'WAIT_TIMEOUT','key_retention':'expired; no preserved key or plaintext','library_native_mp4':'NOT_RUN'})})
        del aes
        raise SystemExit('bounded wait expired')
main()
