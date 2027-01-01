"""Deterministic authoring primitives. IDs are versioned; keys derive from semantic values."""
from __future__ import annotations
import collections,hashlib,json,math,random,re
from fractions import Fraction
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
BANKS=collections.defaultdict(list)
PROOFS={}
SOURCES={
 'math':'https://new.testcenter.kz/?page_id=23376',
 'mathLiteracy':'https://new.testcenter.kz/?page_id=23376',
 'informatics':'https://new.testcenter.kz/?page_id=23376',
 'reading':'https://testcenter.kz/wp-content/uploads/2025/10/00_Оқу-сауаттылығы_каз.pdf',
 'physics':'https://openstax.org/details/books/college-physics-2e',
 'chemistry':'https://openstax.org/details/books/chemistry-2e',
 'biology':'https://openstax.org/details/books/biology-2e',
 'geography':'https://new.testcenter.kz/?page_id=23376',
 'python':'https://docs.python.org/3/tutorial/',
 'law':'https://adilet.zan.kz/kaz/docs/K2600000000',
 'history':'https://e-history.kz/kz/chronology',
 'worldHistory':'https://openstax.org/details/books/world-history-volume-2',
 'foreignLanguage':'https://learnenglish.britishcouncil.org/grammar',
 'kazakhLanguage':'https://emle.kz/',
 'russianLanguage':'https://gramota.ru/',
 'kazakhLiterature':'https://adebiportal.kz/kz',
 'russianLiterature':'https://www.culture.ru/literature',
}
RATIONALE={'easy':'Бір анық білімді немесе бір амалдан тұратын байланысты қолдану.', 'medium':'Кемінде екі байланысты қадам: шартты модельге аудару және нәтижені есептеу не салыстыру.', 'hard':'Бірнеше шартты біріктіру, аралық нәтижелерді есептеу және шектеу бойынша қорытынды шығару.'}
def fmt(x):
 if isinstance(x,Fraction):return str(x.numerator) if x.denominator==1 else f'{x.numerator}/{x.denominator}'
 if isinstance(x,float):return str(round(x,6)).rstrip('0').rstrip('.') if not x.is_integer() else str(int(x))
 return str(x)
def nums(correct,step=1):
 return [fmt(correct),fmt(correct+step),fmt(correct-step),fmt(correct+2*step),fmt(correct-2*step)]
def item(subject,family,level,text,correct,wrong,explanation,topic=None,kind='singleChoice',context=None,context_id=None,context_size=None,position=None,code=None,source=None,rationale=None,proof=None,topics=None,release_id=None):
 values=[fmt(v) for v in (correct if isinstance(correct,list) else [correct])];bad=[fmt(v) for v in wrong]
 choices=list(dict.fromkeys(values+bad))
 total=6 if kind in ['multipleChoice','matching'] else 4
 if len(set(values))!=len(values) or len(choices)<total:raise ValueError((subject,family,'not enough unique choices',values,bad))
 choices=values+ [v for v in choices if v not in values][:total-len(values)]
 qid=release_id or f'{subject}_v3_{len(BANKS[subject])+1:05d}'; rng=random.Random(qid);rng.shuffle(choices)
 q={'id':qid,'subject':subject,'topic':topic or family,'subtopic':family,'family':family,'type':kind,'difficulty':level,'difficultyRationale':rationale or RATIONALE[level],'text':text,'options':[{'id':chr(65+i),'text':v} for i,v in enumerate(choices)],'correctAnswers':[chr(65+i) for i,v in enumerate(choices) if v in values],'explanation':explanation,'curriculumObjective':family.replace('_',' '),'points':2 if kind in ['multipleChoice','matching'] else 1,'contentVersion':3,'review':{'method':'editorial-and-rule-validation','empiricalCalibration':False},'source':source or SOURCES.get(subject,SOURCES['math'])}
 if topics and len(set(topics))>1:q['mixedTopics']=True
 if context is not None:q['context']=context
 if context_id:q.update(contextId=context_id,contextSize=context_size,contextPosition=position)
 if code:q['code']=code
 if proof is not None:PROOFS[qid]=proof
 BANKS[subject].append(q);return q

def scalar(subject,family,level,text,answer,explanation,topic=None,**kwargs):
 opts=nums(answer,step=kwargs.pop('step',1));return item(subject,family,level,text,opts[0],opts[1:],explanation,topic,proof={'kind':'scalar','value':fmt(answer)},**kwargs)

def statements(subject,family,level,prompt,truths,falses,explanation,topic=None,kind='multipleChoice',**kwargs):
 return item(subject,family,level,prompt,truths,falses,explanation,topic,kind=kind,proof={'kind':'statements','true':truths},**kwargs)

def pair_item(subject,family,level,text,left,right,wrongleft,wrongright,explanation,topic=None,**kwargs):
 truths=[f'1 — {fmt(left)}',f'2 — {fmt(right)}']
 if isinstance(left,(int,float,Fraction)) and isinstance(right,(int,float,Fraction)):
  # Three choices per row, with alternatives on both sides of the true value.
  # Equal row values remain valid: the row prefix is part of each answer.
  false=[f'1 — {fmt(left-1)}',f'1 — {fmt(left+1)}',f'2 — {fmt(right-1)}',f'2 — {fmt(right+1)}']
 else:
  false=[f'1 — {fmt(wrongleft)}',f'2 — {fmt(wrongright)}',f'1 — {fmt(wrongright)}',f'2 — {fmt(wrongleft)}']
 return statements(subject,family,level,text,truths,false,explanation,topic,kind='matching',**kwargs)

def words(s):return len(s.split())
def stable_signature(q):
 return json.dumps([q['type'],q['text'],q.get('context'),q.get('code')],ensure_ascii=False)

def server_keys_payload():
 path=ROOT/'telegram-api/worker/question-keys.js'
 prefix='export const QUESTION_KEYS='
 previous=json.loads(path.read_text().removeprefix(prefix).strip().removesuffix(';'))
 keys={}
 for questions in BANKS.values():
  for q in questions:
   key=[q['subject'],q['type'],q['points'],''.join(q['correctAnswers']),''.join(o['id'] for o in q['options'])]
   if q['id'] in previous and previous[q['id']]!=key:
    raise ValueError(f"Published answer key changed in place: {q['id']}")
   keys[q['id']]=key
 # Previously published room and daily-test IDs remain gradeable.
 previous.update(keys)
 return path,prefix+json.dumps(previous,ensure_ascii=False,separators=(',',':'))+';\n'

def write_all():
 from curation import REPORT,curate,dependencies
 linked=dependencies()
 stats={}; seen=set(); archived={}
 for subject,qs in BANKS.items():
  unique=[];signatures=set();full_signatures=set()
  for q in qs:
   sig=stable_signature(q);full=json.dumps([q['text'],q.get('context'),q.get('code'),sorted((o['text'],o['id'] in q['correctAnswers']) for o in q['options'])],ensure_ascii=False)
   if sig in signatures or full in full_signatures:continue
   signatures.add(sig);full_signatures.add(full);unique.append(q)
  # Cap the editorial bank's easy share as well as the per-exam quota.
  non_easy=sum(q['difficulty']!='easy' and 'specification' not in q for q in unique);easy_limit=non_easy//9;easy_seen=0;kept=[]
  for q in unique:
   if q['difficulty']=='easy' and 'specification' not in q:
    easy_seen+=1
    if easy_seen>easy_limit and not q.get('contextId'):continue
   kept.append(q)
  unique=curate(subject,kept,linked);BANKS[subject]=unique
  # Old shared assignments have fixed IDs for seven days. Keep only the
  # fields needed to render and score them, never feed these IDs to a picker.
  active={q['id'] for q in unique}
  archived[subject]=[{k:v for k,v in q.items() if k in (
   'id','subject','topic','type','difficulty','text','code','context','options',
   'correctAnswers','points','explanation','mixedTopics'
  )} for q in kept if q['id'] not in active]
  for q in unique:
   assert q['id'] not in seen;seen.add(q['id'])
   assert len(q['options'])==(6 if q['type'] in ['multipleChoice','matching'] else 4) and len({o['text'] for o in q['options']})==len(q['options'])
   assert q['correctAnswers'] and set(q['correctAnswers'])<=set(o['id'] for o in q['options'])
   assert (1<=len(q['correctAnswers'])<=3 if q['type']=='multipleChoice' else len(q['correctAnswers'])==2 if q['type']=='matching' else len(q['correctAnswers'])==1)
  stats[subject]={'count':len(unique),'difficulty':dict(collections.Counter(q['difficulty'] for q in unique)),'types':dict(collections.Counter(q['type'] for q in unique)),'families':len({q['family'] for q in unique})}
 assert len(stats)==16
 assert all(v['count']>=500 for v in stats.values()),[(k,v['count']) for k,v in stats.items() if v['count']<500]
 missing={i for i in linked if '_v3_' in i}-seen
 if missing:raise ValueError(f'Arena question missing: {sorted(missing)[:4]}')
 key_path,key_payload=server_keys_payload()
 folder=ROOT/'miniapp/legacy-training'
 folder.mkdir(exist_ok=True)
 for subject,rows in archived.items():
  (folder/f'{subject}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
 for subject,questions in BANKS.items():
  (ROOT/f'miniapp/data/{subject}.json').write_text(json.dumps(questions,ensure_ascii=False,separators=(',',':')))
 (ROOT/'miniapp/data/catalog.json').write_text(json.dumps({'version':3,'subjects':{k:v['count'] for k,v in stats.items()},'total':sum(v['count'] for v in stats.values())},ensure_ascii=False,separators=(',',':')))
 (ROOT/'reports/content-v3-manifest.json').write_text(json.dumps({'version':3,'difficultyBlueprint':{'easy':10,'medium':40,'hard':50},'subjects':stats,'total':sum(v['count'] for v in stats.values()),'review':'Agent editorial and computational checks; no claim of teacher review or empirical calibration.'},ensure_ascii=False,indent=2))
 (ROOT/'reports/content-v3-answer-proofs.json').write_text(json.dumps({k:v for k,v in PROOFS.items() if k in seen},ensure_ascii=False,indent=2))
 (ROOT/'reports/content-v3-curation.json').write_text(json.dumps(REPORT,indent=2)+'\n')
 key_path.write_text(key_payload)
 print(json.dumps(stats,ensure_ascii=False,indent=2));return stats
