import json,re,collections,pathlib,statistics,hashlib,sys,urllib.request,subprocess
root=pathlib.Path(__file__).resolve().parents[1]
rows=[];issues=[];banks={};samples=[];allids=[]
for path in sorted((root/'miniapp/data').glob('*.json')):
 if path.stem in ['materials','catalog']:continue
 qs=json.loads(path.read_text());banks[path.stem]=qs;diff=collections.Counter(q.get('difficulty') for q in qs);types=collections.Counter(q.get('type') for q in qs)
 stem=lambda q:'\n'.join(str(q.get(k,'')) for k in ['text','context','code'])
 stems=collections.Counter(stem(q).casefold().strip() for q in qs)
 templates=collections.Counter(re.sub(r'\d+','#',stem(q).casefold()) for q in qs)
 leaks=[]
 for q in qs:
  allids.append(q['id']);opts=q.get('options',[]);answers=q.get('correctAnswers',[]);ids=[o['id'] for o in opts];texts=[o['text'].strip().casefold() for o in opts]
  bad=[]
  if len(ids)!=len(set(ids)):bad.append('duplicate_option_ids')
  if len(texts)!=len(set(texts)):bad.append('duplicate_option_texts')
  if not answers or not set(answers)<=set(ids):bad.append('invalid_answer')
  if len(set(answers))!=len(answers):bad.append('duplicate_answer_ids')
  if q['type'] in ['singleChoice','contextSingle'] and len(answers)!=1:bad.append('single_choice_answer_count')
  if q['type']=='contextSingle' and not q.get('context'):bad.append('missing_context')
  if not q.get('explanation'):bad.append('missing_explanation')
  if q['points']!=(2 if q['type'] in ['multipleChoice','matching'] else 1):bad.append('points_mismatch')
  if bad:issues.append({'id':q['id'],'issues':bad})
  correct=[o['text'] for o in opts if o['id'] in answers]
  if q.get('context') and any(len(a)>=4 and a.casefold() in q['context'].casefold() for a in correct):leaks.append(q['id'])
 row={'subject':path.stem,'count':len(qs),'difficulties':dict(diff),'types':dict(types),'topics':len({q['topic'] for q in qs}),'subtopics':len({q.get('subtopic') for q in qs}),'unique_stems':len(stems),'duplicate_stem_excess':len(qs)-len(stems),'numeric_normalized_stems':len(templates),'answer_in_context_count':len(leaks),'answer_in_context_ids':leaks,'live_sha256_matches':None}
 if '--verify-live' in sys.argv:
  try:
   raw=subprocess.run(['curl','--fail','--silent','--show-error','--max-time','25','https://talapker-mini-20261028.web.app/data/'+path.name],capture_output=True,check=True).stdout;row['live_sha256_matches']=hashlib.sha256(raw).digest()==hashlib.sha256(path.read_bytes()).digest()
  except Exception as e:row['live_error']=str(e)
 rows.append(row)
 for level in ['easy','medium','hard']:
  for q in [q for q in qs if q['difficulty']==level][:2]:samples.append(q)
 for typ in ['contextSingle','multipleChoice','matching']:
  found=[q for q in qs if q['type']==typ]
  if found:samples.append(found[0])
summary={'date':'2026-10-31','total':sum(len(qs) for qs in banks.values()),'difficulties':dict(collections.Counter(q['difficulty'] for qs in banks.values() for q in qs)),'duplicate_ids':len(allids)-len(set(allids)),'structural_issues':issues,'subjects':rows}
(root/'reports/question-bank-audit-2026-10-31.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
(root/'reports/question-bank-audit-samples.json').write_text(json.dumps(samples,ensure_ascii=False,indent=2))
for r in rows:print(json.dumps({k:v for k,v in r.items() if not k.endswith('_ids')},ensure_ascii=False))
print('TOTAL',summary['total'],'DIFFICULTY',summary['difficulties'],'SCHEMA ISSUES',len(issues),'DUPLICATE IDS',summary['duplicate_ids'],'SAMPLES',len(samples))
