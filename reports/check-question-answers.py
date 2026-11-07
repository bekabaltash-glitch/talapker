import json,re,math,pathlib,collections,statistics,ast,keyword
from fractions import Fraction
root=pathlib.Path(__file__).resolve().parents[1];checked=[];errors=[];skipped=[]
num=lambda t:[int(x) for x in re.findall(r'-?[0-9]+',t)]
for sub in ['mathematics','mathLiteracy','informatics']:
 for q in json.loads((root/f'miniapp/data/{sub}.json').read_text()):
  t=q['text'];c=q.get('context','');code=q.get('code','');kind=q['subtopic'];expected=None
  try:
   if sub=='mathematics' and q['type']=='singleChoice':
    n=num(t)
    if kind=='linear':expected=n[0]+1 if 'x >' in t else (n[2]-n[1])/n[0]
    elif kind=='quadratic':
     m=re.search(r'x² ([+−]) ([0-9]+)x ([+−]) ([0-9]+)',t);b=int(m[2])*(1 if m[1]=='+' else -1);d=int(m[4])*(1 if m[3]=='+' else -1);expected=max((-b+math.sqrt(b*b-4*d))/2,(-b-math.sqrt(b*b-4*d))/2)
    elif kind=='powers':expected=n[0]**n[1]*n[2]**n[3]
    elif kind=='radicals':expected=math.sqrt(n[0])
    elif kind=='logarithms':expected=round(math.log(n[1],n[0]),8)
    elif kind=='arithmetic_progression':expected=n[0]+(n[2]-1)*n[1]
    elif kind=='geometric_progression':expected=n[0]*n[1]**(n[2]-1)
    elif kind=='derivative':expected=2*n[0]*n[2]
    elif kind=='integral':expected=n[1]*n[0]**2/2
    elif kind=='functions':expected=n[0]*n[2]-n[1]
    elif kind=='linear_systems':expected=(n[0]+n[1])/2
    elif kind=='triangle_area':expected=n[0]*n[1]/2
    elif kind=='metric_relations':expected=math.hypot(*n)
    elif kind=='circle':expected=str(n[0]**2)+'π см²'
    elif kind=='prism_volume':expected=math.prod(n)
    elif kind=='dot_product':expected=n[0]*n[2]+n[1]*n[3]
    elif kind=='combinatorial_model':expected=math.comb(n[0],2)
   elif sub=='mathematics' and q['type']=='contextSingle':
    n=num(c)
    if kind=='cylinder_volume':expected=str(n[0]**2*n[1])+'π см³'
    elif kind=='linear_model':expected=n[0]+n[1]*n[2]
    elif kind=='arithmetic_progression':expected=n[0]+(num(t)[0]-1)*n[1]
    elif kind=='mathematical_modelling':expected=2*(n[0]+n[1])-n[2]
    # Motion prompts omit initial distance; intentionally excluded from numeric certification.
   elif sub=='mathLiteracy':
    n=num(t)
    if kind=='percentages':expected=n[0]*(100-n[1])/100
    elif kind=='ratios' or kind=='dependent_quantities':expected=n[0]*n[1]
    elif kind=='mean':expected=statistics.mean(n)
    elif kind=='median':expected=statistics.median(n)
    elif kind=='probability':expected=Fraction(n[0],n[0]+n[1])
    elif kind=='scale':expected=n[1]*n[2]
    elif kind=='perimeter_area':expected=2*sum(n)
    elif kind=='surface_area':a,b,d=n;expected=2*(a*b+a*d+b*d)
    elif kind=='table_analysis':expected=max(num(c))
    elif kind=='linear_model':expected=n[0]+n[1]*n[2]
    elif kind=='sequences':expected=n[0]+4*n[1]
   elif sub=='informatics':
    n=num(code or t)
    if kind=='sorting':expected=sorted(n)[1]
    elif kind=='python_loops':a,b=map(int,re.search(r'range\(([0-9]+), ([0-9]+)\)',code).groups());expected=sum(range(a,b))
    elif kind=='python_algorithms':a,b=map(int,re.search(r'range\(([0-9]+), ([0-9]+)\)',code).groups());expected=sum(x for x in range(a,b) if x%2==0)
    elif kind=='python_branching':expected=abs(n[0]-n[1])
    elif kind=='python_lists':values=ast.literal_eval(re.search(r'= (\[.*\])',code)[1]);index=int(re.search(r'data\[([0-9]+)\]',code)[1]);expected=values[index]
    elif kind=='strings':word=re.search(r"text = '([^']*)'",code)[1];a,b=map(int,re.search(r'text\[([0-9]+):([0-9]+)\]',code).groups());expected=word[a:b]
    elif kind=='functions' and code:expected=n[0]*n[2]+n[1]
    elif kind=='python_operators':expected=n[0]**n[1]
    elif kind=='information_measurement':expected=n[0]*n[1] if 'символ' in t else n[0]*8
    elif kind=='number_systems':
     if 'екілік санау жүйесіндегі жазылуын' in t:expected=bin(n[0])[2:]
     elif 'ондық санау' in t:expected=int(str(n[0]),2)
    elif kind=='computer_logic':expected=int((n[0]>n[1])!=(n[2]%n[3]==0))
    elif kind=='python_syntax' and q['type']=='multipleChoice':expected={o['id'] for o in q['options'] if o['text'].isidentifier() and not keyword.iskeyword(o['text'])}
   if expected is None:skipped.append(q['id']);continue
   answers=[o['text'] for o in q['options'] if o['id'] in q['correctAnswers']]
   if isinstance(expected,set):good=expected==set(q['correctAnswers'])
   elif isinstance(expected,(int,float,Fraction)):
    good=len(answers)==1 and math.isclose(float(Fraction(answers[0].replace(',','.'))),float(expected),rel_tol=1e-9,abs_tol=1e-9)
   else:good=answers==[expected]
   checked.append(q['id'])
   if not good:errors.append({'id':q['id'],'expected':str(expected),'key':answers,'text':t})
  except Exception as e:skipped.append(q['id'])
result={'method':'Independent arithmetic and restricted parsing of displayed questions; no generator answer metadata reused, no question code executed. Ambiguous motion excluded. Not a complete subject-expert certification.','checked_count':len(checked),'by_subject':dict(collections.Counter(i.split('_kk_')[0] for i in checked)),'mismatches':errors,'skipped_count':len(skipped),'checked_ids':checked}
(root/'reports/question-answer-check-2026-10-31.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps({k:v for k,v in result.items() if k!='checked_ids'},ensure_ascii=False,indent=2))
