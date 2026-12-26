import csv, hashlib, io, json, math, re, unicodedata, urllib.request, collections, itertools, pathlib, os, sys
SOURCE_COMMIT="df5005839e07835de406a81d65fecabbf45a84fa"
SOURCE_BLOB="c4b0b7f86c3ebe73a3746cee4eeb53db2fa3a7af"
SOURCE_URL=f"https://raw.githubusercontent.com/fraserg1/fraud-job-detection/{SOURCE_COMMIT}/fake_job_postings.csv"
EXPECTED_BYTES=50043721
OUT=pathlib.Path("tianyan-v02-r9/collaboration-result.json")
def digest(x): return hashlib.sha256(x).hexdigest()
def js(o): return json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def save(o): OUT.write_text(json.dumps(o,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
r={"scope":"R9 dual-model collaboration and review allocation; historical test locked", "source":{"url":SOURCE_URL,"commit":SOURCE_COMMIT,"expected_git_blob":SOURCE_BLOB,"expected_bytes":EXPECTED_BYTES}, "status":"STARTED"}
try:
    with urllib.request.urlopen(urllib.request.Request(SOURCE_URL,headers={"User-Agent":"Tianyan-audit/1.0"}),timeout=90) as f:
        raw=f.read(EXPECTED_BYTES+1)
    actual_blob=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
    r["source"].update(bytes=len(raw),sha256=digest(raw),actual_git_blob=actual_blob,verified=(len(raw)==EXPECTED_BYTES and actual_blob==SOURCE_BLOB))
    save(r)
    if not r["source"]["verified"] or r["source"]["sha256"]!="cec194ca0185a973d9c339d7d83c43d80fb65b2efdcd5f5a7a12c80c85cae3e2": raise ValueError("source integrity mismatch")
    text=raw.decode("utf-8-sig",errors="strict")
    del raw
    rd=csv.reader(io.StringIO(text,newline=""),strict=True)
    header=next(rd); prev=rd.line_num
    rows=[]; widths=[]; multi=[]; errors=[]; ids=set(); duplicate_ids=[]; counts=collections.Counter()
    required={"job_id","fraudulent","title","description","company_profile","requirements","benefits"}
    if not required.issubset(header) or len(set(header))!=len(header): raise ValueError("unexpected schema")
    for cells in rd:
        start=prev+1; end=rd.line_num; prev=end
        if len(cells)!=len(header):
            widths.append({"start_line":start,"end_line":end,"fields":len(cells)}); continue
        item=dict(zip(header,cells))
        id=item["job_id"]; label=item["fraudulent"]
        if not id.isdigit() or label not in ("0","1"):
            errors.append({"physical_start":start,"physical_end":end}); continue
        k=int(id)
        if k in ids: duplicate_ids.append(k)
        ids.add(k); counts[label]+=1
        if end>start: multi.append({"id":k,"physical_lines":end-start+1})
        rows.append(item)
    del text
    r["parse"]={"header":header,"logical_rows":len(rows),"class_counts":dict(counts),"unique_ids":len(ids),"duplicate_ids":duplicate_ids,"missing_ids":sorted(set(range(1,17881))-ids),"extra_ids":sorted(ids-set(range(1,17881))),"physical_lines":prev,"quoted_multiline_count":len(multi),"multiline_ids_first_30":multi[:30],"wrong_width_count":len(widths),"wrong_width_first_30":widths[:30],"invalid_id_or_label_count":len(errors),"historical_11":"historical IDs not available; valid quoted multiline records are not malformed CSV; direct one-to-one comparison unavailable"}
    save(r)
    if len(rows)!=17880 or counts!={"0":17014,"1":866} or len(ids)!=17880 or widths or errors or duplicate_ids or ids!=set(range(1,17881)): raise ValueError("published count or integrity gate failed")
    fields=["title","company_profile","description","requirements","benefits"]
    patterns=[("email",r"\b[\w.%+-]+@[\w.-]+\.[a-z]{2,}\b"),("url",r"(?:https?://|www\.)[^\s<>]+"),("phone",r"(?<!\w)(?:\+?\d[\d(). \-]{7,}\d)(?!\w)"),("long_id",r"(?<!\w)\d{6,}(?!\w)"),("html",r"<[^>]*>")]
    patterns=[(k,re.compile(p,re.I)) for k,p in patterns]
    replacements=collections.Counter()
    def red(s,track=True):
        s=unicodedata.normalize("NFKC",s)
        for k,p in patterns:
            s,n=p.subn(" "+k+"token ",s)
            if track: replacements[k]+=n
        return " ".join(s.lower().split())
    def norm(s): return " ".join(re.findall(r"[a-z0-9]+",s))
    docs=[]
    for x in rows:
        vals=[red(x[f]) for f in fields]
        full=" ".join(vals); desc=vals[2]
        # only redacted text used by model; raw corpus and redacted text are never committed.
        meta={}
        for f in ["telecommuting","has_company_logo","has_questions"]:
            meta[f]=float(x[f]=="1")
        for f,v in zip(fields,vals):
            meta[f+"_missing"]=float(not v)
            meta[f+"_log_words"]=math.log1p(len(v.split()))
        for f in ["location","department","salary_range","employment_type","required_experience","required_education","industry","function"]:
            meta[f+"_missing"]=float(not x[f].strip())
        for f in ["employment_type","required_experience","required_education","industry","function"]:
            meta[f+"="+norm(x[f])[:100]]=1.0
        docs.append({"id":int(x["job_id"]),"y":int(x["fraudulent"]),"text":full,"key":norm(full),"desc":norm(desc),"meta":meta})
    del rows
    r["redaction"]={"method":"regex email/url/phone/long numeric identifiers/HTML, NFKC, lowercasing","substitutions":dict(replacements),"rows_processed":len(docs),"limitations":"names, addresses and other unstructured PII may remain; no claim of complete anonymization; no row-level text published"}
    groups=collections.defaultdict(list)
    for d in docs: groups[d["key"]].append(d)
    clean=[]; conflict=0; conflict_groups=0; removed=0
    for g in groups.values():
        if len({d["y"] for d in g})>1: conflict+=len(g);conflict_groups+=1;continue
        clean.append(min(g,key=lambda x:x["id"])); removed+=len(g)-1
    r["dedup"]={"exact_groups":len(groups),"removed_same_label_duplicates":removed,"quarantined_conflicting_rows":conflict,"conflicting_groups":conflict_groups,"retained_rows":len(clean),"retained_class_counts":dict(collections.Counter(str(x["y"]) for x in clean))}
    assert len(clean)+removed+conflict==17880
    # Group exact or normalized description matches and SimHash near copies (Hamming <=3).
    parent=list(range(len(clean)))
    def root(x):
        while parent[x]!=x:
            parent[x]=parent[parent[x]];x=parent[x]
        return x
    def union(a,b):
        a,b=root(a),root(b)
        if a!=b:parent[max(a,b)]=min(a,b)
    seen={}
    for i,d in enumerate(clean):
        desc=d["desc"]
        if len(desc)<40:continue
        if desc in seen:union(i,seen[desc])
        else:seen[desc]=i
    # Restrict near-duplicate grouping to descriptions with >=12 words.
    buckets=collections.defaultdict(list); signatures={}; near_edges=0
    for i,d in enumerate(clean):
        words=d["desc"].split()
        if len(words)<12:continue
        hashes=[int.from_bytes(hashlib.blake2b(" ".join(t).encode(),digest_size=8).digest(),"big") for t in set(zip(words,words[1:],words[2:]))]
        if not hashes:continue
        sums=[0]*64
        for h in hashes:
            for k in range(64):sums[k]+=1 if (h>>k)&1 else -1
        sig=sum((1<<k) for k,x in enumerate(sums) if x>=0); signatures[i]=sig
        candidates=set()
        for k in range(4):
            key=(k,(sig>>(16*k))&65535); candidates.update(buckets[key]); buckets[key].append(i)
        for j in candidates:
            if (sig^signatures[j]).bit_count()<=3:
                union(i,j);near_edges+=1
    clusters=collections.defaultdict(list)
    for i,d in enumerate(clean):clusters[root(i)].append(d)
    r["dedup"].update(near_group_count=len(clusters),near_pair_edges=near_edges,largest_group=max(map(len,clusters.values())),near_method="normalized description equality plus trigrams SimHash Hamming <=3; approximate, not all paraphrases")
    splits={"train":[],"validation":[],"test":[]}; split_groups={k:set() for k in splits}
    for group in clusters.values():
        key=digest(str(min(d["id"] for d in group)).encode());u=int(key[:8],16)/2**32
        name="train" if u<.70 else ("validation" if u<.85 else "test")
        split_groups[name].add(key)
        for d in group: d["group"]=key
        splits[name].extend(group)
    assert not any(split_groups[a]&split_groups[b] for a,b in itertools.combinations(splits,2))
    split_manifest={k:sorted(d["id"] for d in v) for k,v in splits.items()}
    r["split"]={"method":"deterministic group hash, approximate 70/15/15; label independent","manifest_sha256":digest(js(split_manifest)),"counts":{k:len(v) for k,v in splits.items()},"group_counts":{k:len(v) for k,v in split_groups.items()},"group_overlap":0}
    save(r)

    if r["split"]["manifest_sha256"]!="54a081962654ed1ba6a7b5693a76ea340431401f8c90d99cae4ccbbf866a9cd4":
        raise ValueError("R3 split manifest diverged")

    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import average_precision_score
    from scipy.sparse import hstack
    import numpy as np
    from sklearn import __version__ as skver
    lock_count=len(splits["test"]); locked_groups={d["group"] for d in splits["test"]}
    del splits["test"]
    dev=splits["train"]+splits["validation"]
    assert not locked_groups&{d["group"] for d in dev}




    seeds=[47,101,587,907,1031,1229]
    r["protocol"]={"scope":"six retrospective development resamplings: four matched R8 and two new partitions of the same corpus; not independent external blind, groups can overlap across seeds","locked_r3_test_count":lock_count,"locked_r3_test_scored":False,"development_rows":len(dev),"seeds":seeds,"matched_calibration":"R8 group split and selection/calibration partition; same fit, selection, calibration, evaluation per candidate; model fit on fit; calibrators and stack on selection; policy thresholds frozen on calibration before evaluation labels are read","candidates":["A_reference","B_SVM","C_equal_mean","D_regularized_dual_stack","E_consensus_high_max_review","F_consensus_high_blended_review"],"policies":["empirical_5","wilson_5","wilson_5_review_4"],"primary_policy":"wilson_5","target":"every evaluation split miss <= .10 and combined normal high+review <= .05; special resource policy additionally review <= .04 of all records","review":"high-risk threshold calibrated at normal high <=1%; review is flagged not high. E/F high-risk uses both models via minimum score; low threshold uses max or a fixed blend; all flags count toward FPR. Review cap <=4% applied on calibration, actual evaluation may exceed; not an operational guarantee.","paired":"under each policy compare shared/disagreeing decisions from the two baselines and number of common baseline misses rescued by each candidate; no row-level outputs.","software":{"scikit_learn":skver,"numpy":np.__version__}}
    r["runs"]=[];save(r)
    def metrics(y,p):
        y=np.asarray(y);p=np.asarray(p);tp=int(((y==1)&(p==1)).sum());tn=int(((y==0)&(p==0)).sum());fp=int(((y==0)&(p==1)).sum());fn=int(((y==1)&(p==0)).sum())
        prec=tp/max(1,tp+fp); rec=tp/max(1,tp+fn)
        return {"tp":tp,"tn":tn,"fp":fp,"fn":fn,"precision":prec,"recall":rec,"miss_rate":1-rec,"fpr":fp/max(1,fp+tn),"f1":2*prec*rec/max(1e-15,prec+rec)}
    def operating(score,y,cap):
        s=np.asarray(score);y=np.asarray(y);order=np.argsort(-s,kind="stable");s=s[order];y=y[order];tp=fp=0;pos=int(y.sum());neg=len(y)-pos
        threshold=float(np.nextafter(max(s),np.inf));best=(0.,0.,threshold);i=0
        while i<len(s):
            j=i+1
            while j<len(s) and s[j]==s[i]:j+=1
            z=int(y[i:j].sum());tp+=z;fp+=j-i-z
            if fp/max(1,neg)<=cap:
                cand=(tp/max(1,pos),tp/max(1,tp+fp),float(s[i]))
                if cand>best:best=cand
            i=j
        return best[2]
    def matrices(vec,kind,parts):
        xs=[[d[kind] for d in a] for a in parts]
        return [vec.fit_transform(xs[0]),vec.transform(xs[1]),vec.transform(xs[2])]
    def lr(): return LogisticRegression(C=1.0,class_weight="balanced",solver="liblinear",max_iter=300,random_state=42)
    def tier(y,v,hi,lo):
        lo=min(hi,lo);high=v>=hi;review=(v>=lo)&(~high);pas=v<lo
        a={"high":int(high.sum()),"review":int(review.sum()),"pass":int(pas.sum()),"fraud_high":int((high&(y==1)).sum()),"fraud_review":int((review&(y==1)).sum()),"fraud_pass":int((pas&(y==1)).sum()),"normal_high":int((high&(y==0)).sum()),"normal_review":int((review&(y==0)).sum()),"normal_pass":int((pas&(y==0)).sum())}
        a.update(review_rate=a["review"]/len(y),miss_rate=a["fraud_pass"]/max(1,int(y.sum())),normal_flag_rate=(a["normal_high"]+a["normal_review"])/max(1,int((y==0).sum())),high_precision=a["fraud_high"]/max(1,a["high"]))
        a["target_met"]=a["miss_rate"]<=.10 and a["normal_flag_rate"]<=.05
        return a

    def upper(fp,n,z=1.645):
        if not n: return 1.
        p=fp/n
        return (p+z*z/(2*n)+z*math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n)
    def pick(score,y,forced,cap=.05,conservative=True):
        score=np.asarray(score);y=np.asarray(y);forced=np.asarray(forced,dtype=bool)
        neg=int((y==0).sum()); pos=int((y==1).sum())
        tp=int((forced&(y==1)).sum());fp=int((forced&(y==0)).sum())
        bound=lambda f: upper(f,neg) if conservative else f/max(1,neg)
        threshold=float(np.nextafter(max(score),np.inf))
        if bound(fp)>cap: return threshold,False
        best=(tp/max(1,pos),tp/max(1,tp+fp),threshold)
        ix=np.flatnonzero(~forced);ix=ix[np.argsort(-score[ix],kind="stable")]
        i=0
        while i<len(ix):
            j=i+1
            while j<len(ix) and score[ix[j]]==score[ix[i]]:j+=1
            z=int(y[ix[i:j]].sum());tp+=z;fp+=j-i-z
            if bound(fp)<=cap:
                candidate=(tp/max(1,pos),tp/max(1,tp+fp),float(score[ix[i]]))
                if candidate>best:best=candidate
            else: break
            i=j
        return best[2],True
    def route(y,score,high_cut,low_cut,forced):
        forced=np.asarray(forced,dtype=bool)
        high=(score>=high_cut)&(~forced); flagged=(score>=min(high_cut,low_cut))|forced
        review=flagged&(~high); passed=~flagged
        out=metrics(y,flagged)
        for name,mask in (("high",high),("review",review),("pass",passed),("forced_review",forced)):
            out[name]=int(mask.sum());out["fraud_"+name]=int((mask&(y==1)).sum());out["normal_"+name]=int((mask&(y==0)).sum())
        out.update(review_rate=out["review"]/len(y),forced_review_rate=out["forced_review"]/len(y),high_precision=out["fraud_high"]/max(1,out["high"]),normal_flag_wilson_upper=upper(out["fp"],int((y==0).sum())),target_met=out["miss_rate"]<=.10 and out["fpr"]<=.05)
        assert out["high"]+out["review"]+out["pass"]==len(y) and out["forced_review"]<=out["review"]
        return out

    from sklearn.metrics import brier_score_loss, log_loss
    def logit(x):
        x=np.clip(np.asarray(x),1e-6,1-1e-6)
        return np.log(x/(1-x))
    def calibrate(t,v,y,sel):
        m=LogisticRegression(C=1.,solver="lbfgs",max_iter=300,random_state=42)
        m.fit(logit(t[sel]).reshape(-1,1),y[sel])
        return m.predict_proba(logit(t).reshape(-1,1))[:,1],m.predict_proba(logit(v).reshape(-1,1))[:,1]
    def cutoff(t,y,kind):
        if kind=="empirical_5": return operating(t,y,.05),True
        if kind=="wilson_5": return pick(t,y,np.zeros(len(y),dtype=bool),.05,True)
        # Simultaneous normal-risk and overall queue calibration caps, including high-risk alerts.
        order=np.argsort(-t,kind="stable");t=t[order];y=y[order]
        neg=int((y==0).sum());pos=int((y==1).sum());tp=fp=0;i=0
        best=(0.,0.,float(np.nextafter(max(t),np.inf)))
        if upper(0,neg)>.05:return best[2],False
        while i<len(t):
            j=i+1
            while j<len(t) and t[j]==t[i]:j+=1
            z=int(y[i:j].sum());tp+=z;fp+=j-i-z
            if upper(fp,neg)>.05 or (tp+fp)/len(y)>.06:break
            v=(tp/max(1,pos),tp/max(1,tp+fp),float(t[i]))
            if v>best:best=v
            i=j
        return best[2],True
    def policy_metrics(y,s,hi,lo):
        m=route(y,s,hi,lo,np.zeros(len(y),dtype=bool))
        m["alert_rate"]=(m["high"]+m["review"])/len(y)
        m["queue_target_met"]=m["target_met"] and m["alert_rate"]<=.06
        return m
    def quality(y,s):
        s=np.clip(s,1e-8,1-1e-8)
        return {"brier":float(brier_score_loss(y,s)),"log_loss":float(log_loss(y,s,labels=[0,1])),"average_precision":float(average_precision_score(y,s))}

    from sklearn.naive_bayes import ComplementNB
    from sklearn.svm import LinearSVC
    from sklearn.decomposition import TruncatedSVD
    from sklearn.ensemble import HistGradientBoostingClassifier
    from sklearn.preprocessing import StandardScaler
    import warnings
    from sklearn.exceptions import ConvergenceWarning
    def calibrate_margin(t,v,y,sel):
        scale=StandardScaler()
        scale.fit(np.asarray(t[sel]).reshape(-1,1))
        z=scale.transform(np.asarray(t).reshape(-1,1));zz=scale.transform(np.asarray(v).reshape(-1,1))
        m=LogisticRegression(C=1.,solver="lbfgs",max_iter=300,random_state=42)
        m.fit(z[sel],y[sel])
        return m.predict_proba(z)[:,1],m.predict_proba(zz)[:,1]

    def review_cut(t,h,y,hi):
        neg=int((y==0).sum());pos=int((y==1).sum());hm=h>=hi
        order=np.argsort(-t,kind="stable");i=0;tp=fp=rv=0
        best=(0.,0.,float(np.nextafter(max(t),np.inf)))
        if upper(0,neg)>.05:return best[2],False
        while i<len(order):
            j=i+1
            while j<len(order) and t[order[j]]==t[order[i]]:j+=1
            ix=order[i:j];z=int(y[ix].sum());tp+=z;fp+=len(ix)-z;rv+=int((~hm[ix]).sum())
            if upper(fp,neg)>.05 or rv/len(y)>.04:break
            v=(tp/max(1,pos),tp/max(1,tp+fp),float(t[order[i]]))
            if v>best:best=v
            i=j
        return best[2],True
    def dual_route(y,s,h,hi,lo):
        flag=s>=lo;high=flag&(h>=hi);review=flag&~high;passed=~flag
        o=metrics(y,flag)
        for name,mask in (("high",high),("review",review),("pass",passed)):
            o[name]=int(mask.sum());o["fraud_"+name]=int((mask&(y==1)).sum());o["normal_"+name]=int((mask&(y==0)).sum())
        o.update(review_rate=o["review"]/len(y),alert_rate=(o["high"]+o["review"])/len(y),high_precision=o["fraud_high"]/max(1,o["high"]),normal_flag_wilson_upper=upper(o["fp"],int((y==0).sum())),target_met=o["miss_rate"]<=.10 and o["fpr"]<=.05)
        o["review_target_met"]=o["target_met"] and o["review_rate"]<=.04
        assert o["high"]+o["review"]+o["pass"]==len(y)
        return o
    for seed in seeds:
        fit=[];tune=[];ev=[]
        for d in dev:
            u=int(digest((f"R5:{seed}:"+d["group"]).encode())[:8],16)/2**32
            (fit if u<.65 else tune if u<.80 else ev).append(d)
        parts=[fit,tune,ev];grp=[{d["group"] for d in aa} for aa in parts]
        assert not any(aa&bb for aa,bb in itertools.combinations(grp,2))
        assert not any(aa&locked_groups for aa in grp)
        sel=np.array([int(digest(("R6:cal:"+str(seed)+":"+d["group"]).encode())[:8],16)/2**32<.5 for d in tune]);cal=~sel
        assert not ({d["group"] for d,m in zip(tune,sel) if m}&{d["group"] for d,m in zip(tune,cal) if m})
        manifest={k:sorted(d["id"] for d in vv) for k,vv in zip(("fit","tune","eval"),parts)}
        submanifest={"selection":sorted(d["id"] for d,m in zip(tune,sel) if m),"calibration":sorted(d["id"] for d,m in zip(tune,cal) if m)}
        yfit=np.array([d["y"] for d in fit]);yt=np.array([d["y"] for d in tune])
        assert len(set(yfit))==len(set(yt[sel]))==len(set(yt[cal]))==2
        word=matrices(TfidfVectorizer(ngram_range=(1,2),min_df=2,max_features=60000,sublinear_tf=True,strip_accents="unicode",dtype=np.float32),"text",parts)
        char=matrices(TfidfVectorizer(analyzer="char",ngram_range=(3,5),min_df=3,max_features=80000,sublinear_tf=True,dtype=np.float32),"text",parts)
        meta=matrices(DictVectorizer(dtype=np.float32),"meta",parts)
        hybrid=[hstack([w,c,m],format="csr") for w,c,m in zip(word,char,meta)]
        ratio=float((yfit==0).sum()/max(1,(yfit==1).sum()))
        wt=math.sqrt(ratio);scale=len(yfit)/((yfit==0).sum()+wt*(yfit==1).sum())
        cw={0:float(scale),1:float(wt*scale)}
        rawref=[]
        for X in (word,hybrid):
            model=LogisticRegression(C=1.,class_weight=cw,solver="liblinear",max_iter=300,random_state=42)
            model.fit(X[0],yfit);rawref.append((model.predict_proba(X[1])[:,1],model.predict_proba(X[2])[:,1]))
        rt,rv=tuple((aa+bb)/2 for aa,bb in zip(*rawref));at,av=calibrate(rt,rv,yt,sel)
        svm=LinearSVC(C=.5,class_weight=cw,dual="auto",max_iter=4000,random_state=42)
        with warnings.catch_warnings(record=True) as captured:
            warnings.simplefilter("always",ConvergenceWarning);svm.fit(hybrid[0],yfit)
        svm_converged=not any(issubclass(x.category,ConvergenceWarning) for x in captured)
        mt,mv=svm.decision_function(hybrid[1]),svm.decision_function(hybrid[2])
        bt,bv=calibrate_margin(mt,mv,yt,sel)
        mean_t=(at+bt)/2;mean_v=(av+bv)/2
        st=np.column_stack([logit(rt),mt]);sv=np.column_stack([logit(rv),mv])
        sc=StandardScaler().fit(st[sel]);st=sc.transform(st);sv=sc.transform(sv)
        stack=LogisticRegression(C=.1,solver="lbfgs",max_iter=300,random_state=42)
        stack.fit(st[sel],yt[sel]);dt=stack.predict_proba(st)[:,1];dv=stack.predict_proba(sv)[:,1]
        mint=np.minimum(at,bt);minv=np.minimum(av,bv)
        cs={"A_reference":(at,av,at,av),"B_SVM":(bt,bv,bt,bv),"C_equal_mean":(mean_t,mean_v,mean_t,mean_v),"D_regularized_dual_stack":(dt,dv,dt,dv),"E_consensus_high_max_review":(np.maximum(at,bt),np.maximum(av,bv),mint,minv),"F_consensus_high_blended_review":(mean_t+.25*np.abs(at-bt),mean_v+.25*np.abs(av-bv),mint,minv)}
        candidates={}
        for n,(t,v,h,g) in cs.items():
            ops={}
            for kind in r["protocol"]["policies"]:
                hi=operating(h[cal],yt[cal],.01)
                if kind=="wilson_5_review_4":lo,ok=review_cut(t[cal],h[cal],yt[cal],hi)
                else:lo,ok=cutoff(t[cal],yt[cal],kind)
                ops[kind]={"low_threshold":lo,"high_threshold":hi,"calibration_feasible":ok,"calibration":dual_route(yt[cal],t[cal],h[cal],hi,lo)}
            candidates[n]={"calibration_quality":quality(yt[cal],t[cal]),"eval_prediction_sha256":digest(js([float(x) for x in v])),"eval_high_score_sha256":digest(js([float(x) for x in g])),"policies":ops}
        freeze={"candidates":candidates,"svm_converged":svm_converged,"weight_sqrt":cw}
        frozen=json.loads(js(freeze));freeze_sha=digest(js(frozen))
        yv=np.array([d["y"] for d in ev]);p=yv==1;z=~p
        for n,c in candidates.items():
            t,v,h,g=cs[n];c["evaluation_quality"]=quality(yv,v)
            for kind,o in c["policies"].items():o["evaluation"]=dual_route(yv,v,g,o["high_threshold"],o["low_threshold"])
        paired={}
        for kind in r["protocol"]["policies"]:
            flags={n:cs[n][1]>=candidates[n]["policies"][kind]["low_threshold"] for n in cs}
            a=flags["A_reference"];b=flags["B_SVM"]
            shared={"both_catch":int((p&a&b).sum()),"reference_only":int((p&a&~b).sum()),"svm_only":int((p&~a&b).sum()),"both_miss":int((p&~a&~b).sum()),"normal_both_flag":int((z&a&b).sum()),"normal_reference_only":int((z&a&~b).sum()),"normal_svm_only":int((z&~a&b).sum()),"normal_both_pass":int((z&~a&~b).sum())}
            paired[kind]={"baseline_pair":shared,"candidate_routing":{}}
            for n,f in flags.items():
                o=candidates[n]["policies"][kind];g=cs[n][3];hi=f&(g>=o["high_threshold"]);rvv=f&~hi;pas=~f;diff=a^b
                d={"common_miss_rescued":int((p&~a&~b&f).sum()),"reference_only_retained":int((p&a&~b&f).sum()),"svm_only_retained":int((p&~a&b&f).sum()),"both_catch_retained":int((p&a&b&f).sum()),"normal_both_pass_flagged":int((z&~a&~b&f).sum()),"normal_reference_only_flagged":int((z&a&~b&f).sum()),"normal_svm_only_flagged":int((z&~a&b&f).sum()),"normal_both_flag_retained":int((z&a&b&f).sum())}
                for key,mask in (("high",hi),("review",rvv),("pass",pas)):
                    d["fraud_disagreement_"+key]=int((p&diff&mask).sum());d["normal_disagreement_"+key]=int((z&diff&mask).sum())
                paired[kind]["candidate_routing"][n]=d
        record={"seed":seed,"counts":{"fit":len(fit),"selection":int(sel.sum()),"calibration":int(cal.sum()),"eval":len(ev)},"classes":{"fit":dict(collections.Counter(map(str,yfit))),"selection":dict(collections.Counter(map(str,yt[sel]))),"calibration":dict(collections.Counter(map(str,yt[cal]))),"eval":dict(collections.Counter(map(str,yv)))},"group_overlap":0,"manifest_sha256":digest(js(manifest)),"selection_calibration_manifest_sha256":digest(js(submanifest)),"freeze_sha256":freeze_sha,"freeze":frozen,"candidates":candidates,"paired":paired,"svm_converged":svm_converged}
        r["runs"].append(record);r["status"]="PARTIAL_DEVELOPMENT_RESAMPLING";save(r)
        del word,char,meta,hybrid,cs,rawref,st,sv
        import gc;gc.collect()
    summary={}
    for n in r["protocol"]["candidates"]:
        qs=[rr["candidates"][n]["evaluation_quality"] for rr in r["runs"]]
        result={"quality_mean":{k:float(np.mean([q[k] for q in qs])) for k in ("brier","log_loss","average_precision")},"policies":{}}
        for kind in r["protocol"]["policies"]:
            rows2=[rr["candidates"][n]["policies"][kind] for rr in r["runs"]];m=[c["evaluation"] for c in rows2]
            result["policies"][kind]={"mean_miss":float(np.mean([x["miss_rate"] for x in m])),"worst_miss":max(x["miss_rate"] for x in m),"mean_fpr":float(np.mean([x["fpr"] for x in m])),"worst_fpr":max(x["fpr"] for x in m),"mean_review_rate":float(np.mean([x["review_rate"] for x in m])),"worst_review_rate":max(x["review_rate"] for x in m),"mean_alert_rate":float(np.mean([x["alert_rate"] for x in m])),"target_pass_seeds":sum(x["target_met"] for x in m),"review_target_pass_seeds":sum(x["review_target_met"] for x in m),"calibration_feasible_seeds":sum(x["calibration_feasible"] for x in rows2),"all_target_met":all(x["target_met"] for x in m) and all(c["calibration_feasible"] for c in rows2)}
        summary[n]=result
    r["summary"]=summary;r["status"]="R9_DEVELOPMENT_RESAMPLING_COMPLETE_NOT_INDEPENDENT_BLIND";save(r)
except Exception as e:
    r["status"]="BLOCKED_OR_FAILED";r["error_type"]=type(e).__name__;r["error_message"]=str(e)[:180];save(r);sys.exit(1)
