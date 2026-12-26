import csv, hashlib, io, json, math, re, unicodedata, urllib.request, collections, itertools, pathlib, os, sys
SOURCE_COMMIT="df5005839e07835de406a81d65fecabbf45a84fa"
SOURCE_BLOB="c4b0b7f86c3ebe73a3746cee4eeb53db2fa3a7af"
SOURCE_URL=f"https://raw.githubusercontent.com/fraserg1/fraud-job-detection/{SOURCE_COMMIT}/fake_job_postings.csv"
EXPECTED_BYTES=50043721
OUT=pathlib.Path("tianyan-v02-r7/recognition-result.json")
def digest(x): return hashlib.sha256(x).hexdigest()
def js(o): return json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def save(o): OUT.write_text(json.dumps(o,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
r={"scope":"R7 matched grouped calibration, imbalance and complementarity; historical test locked", "source":{"url":SOURCE_URL,"commit":SOURCE_COMMIT,"expected_git_blob":SOURCE_BLOB,"expected_bytes":EXPECTED_BYTES}, "status":"STARTED"}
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


    seeds=[47,101,211,307,421,587]
    r["protocol"]={"scope":"six retrospective grouped development resamplings, four matched R6 partitions and two new partitions of same corpus; none external blind; evaluation groups may overlap","locked_r3_test_count":lock_count,"locked_r3_test_scored":False,"development_rows":len(dev),"seeds":seeds,"matched_calibration":"same R6 split and selection/calibration partition; identical fit, selection, calibration and evaluation rows for all candidates within seed; probability calibration and stacking fit on selection, thresholds on calibration, evaluation labels opened only after freeze","candidates":["A_raw_balanced","B_platt_balanced","C_sqrt_weight_calibrated","D_unweighted_calibrated","E_regularized_stack"],"policies":["empirical_5","wilson_5","wilson_5_queue_6"],"target":"each split miss <= .10 and combined normal high+review <= .05; queue policy additionally targets high+review <= .06 of all records","probability":"raw class-weighted scores are not calibrated probabilities; Platt and regularized logistic stack using selection labels only; Brier and log loss computed on evaluation","queue":"fixed total alert workload (high plus review), 6% applied on calibration; evaluate actual review and high tier separately; cannot guarantee deployment quota","software":{"scikit_learn":skver,"numpy":np.__version__}}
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
        # Preserve average sample weight of one to reduce changing effective regularization.
        wt=math.sqrt(ratio); scale=len(yfit)/((yfit==0).sum()+wt*(yfit==1).sum())
        specs={"balanced":"balanced","sqrt":{0:float(scale),1:float(wt*scale)},"unweighted":None}
        scores={}
        for k,cw in specs.items():
            for n,X in (("B",word),("E",hybrid)):
                est=LogisticRegression(C=1.,class_weight=cw,solver="liblinear",max_iter=300,random_state=42)
                est.fit(X[0],yfit)
                scores[k+"_"+n]=(est.predict_proba(X[1])[:,1],est.predict_proba(X[2])[:,1])
        blended={k:tuple((aa+bb)/2 for aa,bb in zip(scores[k+"_B"],scores[k+"_E"])) for k in specs}
        cs={"A_raw_balanced":blended["balanced"],"B_platt_balanced":calibrate(*blended["balanced"],yt,sel),"C_sqrt_weight_calibrated":calibrate(*blended["sqrt"],yt,sel),"D_unweighted_calibrated":calibrate(*blended["unweighted"],yt,sel)}
        stack_keys=list(scores)
        st=np.column_stack([logit(scores[k][0]) for k in stack_keys]);sv=np.column_stack([logit(scores[k][1]) for k in stack_keys])
        stack=LogisticRegression(C=.1,solver="lbfgs",max_iter=300,random_state=42)
        stack.fit(st[sel],yt[sel]);cs["E_regularized_stack"]=(stack.predict_proba(st)[:,1],stack.predict_proba(sv)[:,1])
        candidates={}
        for n,(t,v) in cs.items():
            ops={}
            for kind in r["protocol"]["policies"]:
                lo,ok=cutoff(t[cal],yt[cal],kind)
                hi=max(operating(t[cal],yt[cal],.01),lo)
                ops[kind]={"low_threshold":lo,"high_threshold":hi,"calibration_feasible":ok,"calibration":policy_metrics(yt[cal],t[cal],hi,lo)}
            candidates[n]={"calibration_quality":quality(yt[cal],t[cal]),"eval_prediction_sha256":digest(js([float(x) for x in v])),"policies":ops}
        component={}
        for n in ("B","E"):
            t,v=scores["balanced_"+n];cut,ok=cutoff(t[cal],yt[cal],"wilson_5")
            component[n]={"threshold":cut,"calibration_feasible":ok,"calibration":metrics(yt[cal],t[cal]>=cut),"eval_prediction_sha256":digest(js([float(x) for x in v]))}
        freeze={"candidates":candidates,"component":component,"stack_columns":stack_keys,"weight_sqrt":specs["sqrt"]}
        frozen=json.loads(js(freeze))
        freeze_sha=digest(js(frozen))
        yv=np.array([d["y"] for d in ev])
        for n,c in candidates.items():
            t,v=cs[n];c["evaluation_quality"]=quality(yv,v)
            for kind,o in c["policies"].items():
                o["evaluation"]=policy_metrics(yv,v,o["high_threshold"],o["low_threshold"])
        b=scores["balanced_B"][1]>=component["B"]["threshold"];e=scores["balanced_E"][1]>=component["E"]["threshold"]
        component["B"]["evaluation"]=metrics(yv,b);component["E"]["evaluation"]=metrics(yv,e)
        p=yv==1;z=~p
        paired={"both_catch":int((p&b&e).sum()),"B_only":int((p&b&~e).sum()),"E_only":int((p&~b&e).sum()),"both_miss":int((p&~b&~e).sum()),"normal_both_flag":int((z&b&e).sum()),"normal_B_only":int((z&b&~e).sum()),"normal_E_only":int((z&~b&e).sum())}
        record={"seed":seed,"counts":{"fit":len(fit),"selection":int(sel.sum()),"calibration":int(cal.sum()),"eval":len(ev)},"classes":{"fit":dict(collections.Counter(map(str,yfit))),"selection":dict(collections.Counter(map(str,yt[sel]))),"calibration":dict(collections.Counter(map(str,yt[cal]))),"eval":dict(collections.Counter(map(str,yv)))},"group_overlap":0,"manifest_sha256":digest(js(manifest)),"selection_calibration_manifest_sha256":digest(js(submanifest)),"freeze_sha256":freeze_sha,"freeze":frozen,"candidates":candidates,"component":component,"paired":paired}
        r["runs"].append(record);r["status"]="PARTIAL_DEVELOPMENT_RESAMPLING";save(r)
        del word,char,meta,hybrid,scores,cs,blended,st,sv
        import gc;gc.collect()
    summary={}
    for n in r["protocol"]["candidates"]:
        quality_rows=[rr["candidates"][n]["evaluation_quality"] for rr in r["runs"]]
        result={"quality_mean":{k:float(np.mean([q[k] for q in quality_rows])) for k in ("brier","log_loss","average_precision")},"policies":{}}
        for kind in r["protocol"]["policies"]:
            cs=[rr["candidates"][n]["policies"][kind] for rr in r["runs"]];m=[c["evaluation"] for c in cs]
            result["policies"][kind]={"mean_miss":float(np.mean([x["miss_rate"] for x in m])),"worst_miss":max(x["miss_rate"] for x in m),"mean_fpr":float(np.mean([x["fpr"] for x in m])),"worst_fpr":max(x["fpr"] for x in m),"mean_review_rate":float(np.mean([x["review_rate"] for x in m])),"mean_alert_rate":float(np.mean([x["alert_rate"] for x in m])),"target_pass_seeds":sum(x["target_met"] for x in m),"queue_target_pass_seeds":sum(x["queue_target_met"] for x in m),"calibration_feasible_seeds":sum(x["calibration_feasible"] for x in cs),"all_target_met":all(x["target_met"] for x in m) and all(c["calibration_feasible"] for c in cs)}
        summary[n]=result
    r["summary"]=summary;r["status"]="R7_DEVELOPMENT_RESAMPLING_COMPLETE_NOT_INDEPENDENT_BLIND";save(r)
except Exception as e:
    r["status"]="BLOCKED_OR_FAILED";r["error_type"]=type(e).__name__;r["error_message"]=str(e)[:180];save(r);sys.exit(1)
