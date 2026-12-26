import csv, hashlib, io, json, pathlib, ssl, subprocess, tempfile, urllib.request, urllib.parse, datetime, os
from collections import Counter
ROOT=pathlib.Path("tianyan-v03-r2")
ROOT.mkdir(exist_ok=True)
old=json.loads(pathlib.Path("tianyan-v03-r1/checkpoint.json").read_text())
targets={r["historical_indicator"].replace("[.]",".").lower():r for r in old["legacy"]["rows"]}
url=old["official_datasets"][0]["csv"]
allowed={"opdadm.moi.gov.tw","data.gov.tw","www.moi.gov.tw","www.npa.gov.tw","npa.gov.tw"}
class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        p=urllib.parse.urlsplit(newurl)
        if p.scheme!="https" or p.hostname not in allowed: raise RuntimeError("redirect outside official allowlist")
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=urllib.request.build_opener(SafeRedirect())
out={"version":"V0.3-R2","run_id":os.environ.get("GITHUB_RUN_ID"),"source":url,"timestamp_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"attempts":[],"status":"UNVERIFIED","rows":[]}
# Read only the original official public resource. Limits prevent unbounded downloads.
for accept in ("text/csv,application/octet-stream;q=0.9,*/*;q=0.1","*/*"):
    attempt={"accept":accept}
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"TianyanPublicEvidenceResearch/0.3","Accept":accept,"Accept-Encoding":"identity"})
        with opener.open(req,timeout=35) as resp:
            attempt.update(status=resp.status,content_type=resp.headers.get("Content-Type"),last_modified=resp.headers.get("Last-Modified"),etag=resp.headers.get("ETag"),final_url=resp.geturl())
            raw=resp.read(32*1024*1024+1)
        if len(raw)>32*1024*1024: raise ValueError("file exceeds 32 MiB limit")
        sha=hashlib.sha256(raw).hexdigest()
        with tempfile.NamedTemporaryFile() as f:
            f.write(raw);f.flush()
            external=subprocess.check_output(["sha256sum",f.name],text=True).split()[0]
        attempt.update(response_bytes=len(raw),response_sha256=sha,sha256sum=external,hash_match=sha==external)
        if sha!=external: raise ValueError("hash mismatch")
        parsed=None
        for enc in ("utf-8-sig","cp950","big5"):
            try:
                s=raw.decode(enc)
                reader=csv.DictReader(io.StringIO(s,newline=""))
                col=reader.fieldnames or []
                if not {"民國年月","網域","網站性質","法律依據","聲請單位"}.issubset(set(col)): continue
                parsed=list(reader);break
            except (UnicodeError,csv.Error): continue
        if parsed is None: raise ValueError("response does not match official expected CSV schema")
        # No full raw data, unrelated rows, live URLs, or victim identifiers published.
        malformed=sum(1 for r in parsed if None in r or any(r.get(k) is None for k in col))
        if malformed: raise ValueError("CSV has malformed rows")
        rows=[]
        for indicator,prior in targets.items():
            match=[r for r in parsed if r["網域"].strip().lower().rstrip(".")==indicator]
            matches=[{"month":r["民國年月"],"site_type":r["網站性質"],"legal_basis":r["法律依據"],"applicant":r["聲請單位"]} for r in match]
            rows.append({"id":prior["id"],"historical_indicator":prior["historical_indicator"],"match_count":len(match),"official_rows":matches,"current_activity":"UNKNOWN","recharge_pattern":"UNKNOWN"})
        out.update(status="OFFICIAL_CSV_PARSED",source_bytes=len(raw),source_sha256=sha,source_sha256_independent=external,encoding=enc,header=col,row_count=len(parsed),matched_indicators=sum(r["match_count"]>0 for r in rows),rows=rows)
        out["attempts"].append(attempt);break
    except Exception as e:
        attempt["error"]=str(e)[:300]
        out["attempts"].append(attempt)
if out["status"]!="OFFICIAL_CSV_PARSED":
    out["rows"]=[{"id":p["id"],"historical_indicator":p["historical_indicator"],"match_count":None,"official_rows":None,"current_activity":"UNKNOWN","recharge_pattern":"UNKNOWN"} for p in targets.values()]
    out["status"]="SOURCE_UNAVAILABLE_OR_INVALID_SCHEMA"
(ROOT/"official-csv-result.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in out.items() if k!="rows"},ensure_ascii=False))
