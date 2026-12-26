import csv, hashlib, io, json, math, re, unicodedata, urllib.request, collections, itertools, pathlib, os, sys
SOURCE_COMMIT="df5005839e07835de406a81d65fecabbf45a84fa"
SOURCE_BLOB="c4b0b7f86c3ebe73a3746cee4eeb53db2fa3a7af"
SOURCE_URL=f"https://raw.githubusercontent.com/fraserg1/fraud-job-detection/{SOURCE_COMMIT}/fake_job_postings.csv"
EXPECTED_BYTES=50043721
OUT=pathlib.Path("tianyan-v02-r3/recovery-result.json")
def digest(x): return hashlib.sha256(x).hexdigest()
def js(o): return json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def save(o): OUT.write_text(json.dumps(o,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
r={"scope":"fixed-version EMSCAD re-import; historical byte identity unknown", "source":{"url":SOURCE_URL,"commit":SOURCE_COMMIT,"expected_git_blob":SOURCE_BLOB,"expected_bytes":EXPECTED_BYTES}, "status":"STARTED"}
try:
    with urllib.request.urlopen(urllib.request.Request(SOURCE_URL,headers={"User-Agent":"Tianyan-audit/1.0"}),timeout=90) as f:
        raw=f.read(EXPECTED_BYTES+1)
    actual_blob=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
    r["source"].update(bytes=len(raw),sha256=digest(raw),actual_git_blob=actual_blob,verified=(len(raw)==EXPECTED_BYTES and actual_blob==SOURCE_BLOB))
    save(r)
    if not r["source"]["verified"]: raise ValueError("source integrity mismatch")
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
        docs.append({"id":int(x["job_id"]),"y":int(x["fraudulent"]),"text":full,"key":norm(full),"desc":norm(desc)})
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
        split_groups[name].add(key);splits[name].extend(group)
    assert not any(split_groups[a]&split_groups[b] for a,b in itertools.combinations(splits,2))
    split_manifest={k:sorted(d["id"] for d in v) for k,v in splits.items()}
    r["split"]={"method":"deterministic group hash, approximate 70/15/15; label independent","manifest_sha256":digest(js(split_manifest)),"counts":{k:len(v) for k,v in splits.items()},"group_counts":{k:len(v) for k,v in split_groups.items()},"group_overlap":0}
    save(r)
    # Standalone baseline, not the Tianyan mother model. Train and tune without test labels.
    tok=lambda d: re.findall(r"[a-z][a-z0-9]{1,}",d["text"])
    tc=[collections.Counter(),collections.Counter()]; nc=[0,0]
    for d in splits["train"]:
        y=d["y"];nc[y]+=1;tc[y].update(tok(d))
    vocab=set(tc[0])|set(tc[1]); V=len(vocab); totals=[sum(c.values()) for c in tc]
    weights={w:math.log((tc[1][w]+1)/(totals[1]+V))-math.log((tc[0][w]+1)/(totals[0]+V)) for w in vocab}
    prior=math.log(nc[1]/nc[0])
    def score(d):
        words=tok(d)
        return prior+sum(weights.get(w,0) for w in words)
    def metric(labels,preds):
        tp=sum(a==b==1 for a,b in zip(labels,preds));tn=sum(a==b==0 for a,b in zip(labels,preds))
        fp=sum(a==0 and b==1 for a,b in zip(labels,preds));fn=sum(a==1 and b==0 for a,b in zip(labels,preds))
        precision=tp/(tp+fp) if tp+fp else 0;recall=tp/(tp+fn) if tp+fn else 0
        return {"tp":tp,"tn":tn,"fp":fp,"fn":fn,"precision":precision,"recall":recall,"miss_rate":1-recall,"fpr":fp/(tn+fp) if tn+fp else 0,"f1":2*precision*recall/(precision+recall) if precision+recall else 0}
    vs=[score(d) for d in splits["validation"]];vl=[d["y"] for d in splits["validation"]]
    candidates=sorted(set(vs+[max(vs)+1,0.0]))
    best=max(((metric(vl,[int(s>=t) for s in vs]),t) for t in candidates),key=lambda a:(a[0]["fpr"]<=.05,a[0]["f1"],a[0]["recall"],a[1]))
    threshold=best[1]
    # Hide test labels from scoring; freeze prediction digest before evaluation.
    x_test=[{"id":d["id"],"text":d["text"]} for d in splits["test"]]
    pred=[{"id":d["id"],"score":score(d)} for d in x_test]
    pred_hash=digest(js(pred))
    labels=[d["y"] for d in splits["test"]]
    test_scores=[p["score"] for p in pred];test_pred=[int(s>=threshold) for s in test_scores]
    positive=sum(labels); ranked=sorted(zip(test_scores,labels),reverse=True)
    tp=fp=0; ap=0; prev_recall=0
    for _,g in itertools.groupby(ranked,key=lambda x:x[0]):
        g=list(g);tp+=sum(y for _,y in g);fp+=sum(1-y for _,y in g)
        recall=tp/positive if positive else 0
        ap+=(recall-prev_recall)*tp/(tp+fp);prev_recall=recall
    r["blind_test"]={"scope":"automated held-out model evaluation, not independent human relabeling; test predictions digested before test labels used for scoring","algorithm":"multinomial token Naive Bayes baseline","threshold":threshold,"validation":best[0],"prediction_sha256":pred_hash,"test":metric(labels,test_pred),"test_default_threshold":metric(labels,[int(s>=0) for s in test_scores]),"always_legitimate":metric(labels,[0]*len(labels)),"average_precision":ap,"test_class_counts":dict(collections.Counter(map(str,labels))),"fit_scope":"train only; threshold chosen on validation only; no unresolved case records"}
    r["status"]="RECOVERY_AND_AUTOMATED_HOLDOUT_PASS";save(r)
except Exception as e:
    r["status"]="BLOCKED_OR_FAILED";r["error_type"]=type(e).__name__;r["error_message"]=str(e)[:180];save(r)
    sys.exit(1)
