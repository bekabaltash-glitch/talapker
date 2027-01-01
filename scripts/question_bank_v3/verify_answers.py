"""Independent read-back checks. Does not import generator functions or answer proofs."""
import ast,collections,json,math,re
from fractions import Fraction as F
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def nums(t):return [F(x.replace(',','.')) for x in re.findall(r'-?[0-9]+(?:[.,][0-9]+)?',t)]
def integers(t):return [int(x) for x in re.findall(r'-?[0-9]+',t)]
def oracle(q):
 t=q['text'];f=q['family'];n=nums(t);s=q['subject'];c=q.get('context','')
 if q.get('contextId') and s in ['mathematics','physics','chemistry','biology','geography','informatics']:
  j=q['contextPosition']
  if s=='mathematics':
   L,W=map(F,re.search(r'ұзындығы ([0-9]+) м, ені ([0-9]+) м',c).groups());path=F(*map(int,re.search(r'ені ([0-9]+)/([0-9]+) м біркелкі',c).groups()));price=F(re.search(r'м² үшін ([0-9]+) теңге',c)[1]);fence=F(re.search(r'метрі ([0-9]+) теңге',c)[1]);budget=F(re.search(r'Бюджет ([0-9]+)',c)[1]);inside=(L-2*path)*(W-2*path);per=2*(L+W);cost=inside*price+per*fence
   return [per*fence,inside,L*W-inside,cost,budget-cost][j]
  if s=='physics':
   mass=F(re.search(r'массасы ([0-9]+) кг',c)[1]);time=F(re.search(r'Алғашқы ([0-9]+) секундта',c)[1]);force=F(re.search(r'тұрақты ([0-9]+) Н',c)[1]);free=F(re.search(r'тағы ([0-9]+) секунд',c)[1]);brake=F(re.search(r'модулі ([0-9]+) м/с',c)[1]);acc=force/mass;v=acc*time
   return [v/2,v,acc*time*time/2+v*free,v*v/(2*brake),mass*v*v/2][j]
  if s=='chemistry':
   start=F(re.search(r'Тәжірибеде ([0-9]+) г',c)[1]);water=F(re.search(r'Оған ([0-9]+) г су',c)[1]);evap=F(re.search(r'кейін ([0-9]+) г су',c)[1]);sample=F(re.search(r'дәл ([0-9]+) г сынама',c)[1]);salt=start/5;total=start+water-evap;con=salt/total;leftsalt=salt-sample*con;leftmass=total-sample
   return [salt/(start+water)*100,total,con*100,sample*con,(leftmass/5-leftsalt)/F(4,5)][j]
  if s=='biology':
   total=F(re.search(r'үлгіде ([0-9]+) ұрпақ',c)[1]);return [total/4,total*F(3,4),total/2,F(2,3),F(1,3)][j]
  if s=='geography':
   distance=F(re.search(r'картада ([0-9]+) см',c)[1]);n1=F(re.search(r'ауылда ([0-9]+) адам',c)[1]);n2=F(re.search(r'екіншісінде ([0-9]+) адам',c)[1]);area=F(re.search(r'аумағы ([0-9]+) км',c)[1]);percapita=F(re.search(r'тәулігіне ([0-9]+) литр',c)[1]);daily=(n1+n2)*percapita/1000
   return [2*distance,n1+n2,(n1+n2)/area,daily,daily*365/F(4,5)][j]
  if s=='informatics':
   data=ast.literal_eval(re.search(r'өлшемді тіркеді: (\[[^\]]+\])',c)[1]);plus=int(re.search(r'элементке ([0-9]+) қосылып',c)[1]);corrected=[x+plus for x in data]
   return [sum(data[1:4]),len(data)*4+12,sum(corrected)-sum(data),sum(x for x in corrected if x%2==0),sorted(corrected,reverse=True)[1]-data[0]][j]
 if q['type']!='singleChoice':return None
 if s=='mathLiteracy':
  if f=='authored_unt26_mathliteracy_05_3' and 'Үш түрлі жейде мен төрт түрлі шалбардан' in t:
   return 3*4-1
  if not n:return None
  a=n[0];b=n[1] if len(n)>1 else 0;c0=n[2] if len(n)>2 else 0
  if f=='unit_price':return n[1]/a*n[2]
  if f=='successive_discounts':return a*F(4,5)*F(9,10)
  if f=='unknown_mean':return (a+1)*n[2]-a*n[1]
  if f=='weighted_mean':return (n[0]*n[1]+n[2]*n[3])/(n[0]+n[2])
  if f=='joint_rate':return 1/(1/a+1/b)
  if f=='reverse_percentage':return n[1]/F(5,4)
  if f=='scale_area':return a*b # scale is 1:100, 1cm=1m
  if f=='without_replacement':return a*b/((a+b)*(a+b-1))
  if f=='tariff_threshold':
   fixed1,unit1,fixed2,unit2=[F(v) for v in re.findall(r'([0-9]+) ₸',t)];return (fixed2-fixed1)//(unit1-unit2)+1
  if f=='average_speed':return 2*a*b/(a+b)
  if f=='mixture_concentration':
   mass,added,solute=map(F,re.findall(r'([0-9]+) г',t));return (mass/5+solute)/(mass+added+solute)*100
  if f=='capacity_rounding':return math.ceil(a/b)*n[2]
  if f=='inclusion_exclusion':return a-(b+c0-n[3])
  if f=='fence_optimization':return (a/4)**2-1
  if f=='growth_then_loss':return a-a*F(6,5)*F(3,4)
  if f=='two_stage_work':return (1-n[2]*(1/a+1/b))*a
  if f=='at_least_one':return 1-(1-1/n[1])**2
  if f=='weighted_unknown':return ((n[0]+n[2])*n[3]-n[0]*n[1])/n[2]
  if f=='tax_after_discount':return a*F(85,100)*F(112,100)
  if f=='ratio_after_transfer':return (a+c0)/(b-c0)
  if f=='three_averages':
   # Three days at a, two days at b; six-day target c.
   return 6*n[2]-(3*n[0]+2*n[1])
 if s=='mathematics':
  if f=='linear_equation':return (n[2]-n[1])/n[0]
  if f=='quadratic_roots':return (n[0]+math.sqrt(float(n[0]**2-4*n[1])))/2
  if f=='derivative_value':return 2*n[0]*n[2]-n[1]
  if f=='vector_dot':
   v=nums(t.replace('−','-'));return v[0]*v[3]+v[1]*v[4]+v[2]*v[5]
  if f=='rational_domain':
   A=F(re.search(r'x−([0-9]+)\)',t)[1]);rhs=F(re.search(r'= ([0-9]+)',t)[1]);return rhs-A
  if f=='log_equation':
   A=F(re.search(r'x−([0-9]+)',t)[1]);v=F(re.search(r'log₂\(([0-9]+)\)',t)[1]);rhs=F(re.search(r'= ([0-9]+)',t)[1]);return A+2**int(rhs)/v
  if f=='sequence_sum':
   v3,v7,N=map(F,re.search(r'a₃=([0-9]+), a₇=([0-9]+).*Алғашқы ([0-9]+)',t).groups());d=(v7-v3)/4;a1=v3-2*d;return N*(2*a1+(N-1)*d)/2
  if f=='tangent_intercept':
   a,b,x=integers(t);return b-x*x
  if f=='radical_equation':return n[1]**2-n[0]
  if f=='coordinate_distance':
   coords=[F(v) for v in re.findall(r'[0-9]+',t)];return math.sqrt(float(sum((coords[i]-coords[i+3])**2 for i in range(3))))/2
  if f=='probability_complement':return (1-n[0]/n[1])*(1-n[2]/n[3])
  if f=='rational_inequality':return 2
  if f=='parameter_root_count':
   square=F(re.search(r'px\+([0-9]+)',t)[1]);upper=F(re.search(r'p≤([0-9]+)',t)[1]);return upper-int(math.sqrt(float(square)))
  if f=='log_system':
   plus,minus=map(F,re.findall(r'log₂\(y\)=(-?[0-9]+)',t));u=(plus+minus)/2;v=(plus-minus)/2;return 2*u-v
  if f=='absolute_parameter':
   A,B,R=map(F,re.search(r'\|x−([0-9]+)\|\+\|x−([0-9]+)\|≤([0-9]+)',t).groups());return R+1
  if f=='area_between_curves':return n[0]**3/6
  if f=='optimization_rectangle':return n[0]**2/8
  if f=='binomial_probability':
   denom=F(re.search(r'1/([0-9]+)',t)[1]);return 3*(1-1/denom)/denom**2
  if f=='spatial_section':return math.hypot(float(n[0]),float(n[1]))*n[2]
  if f=='trig_square_sum':return F(337,625)
  if f=='rational_system':
   S,P=map(F,re.search(r'x\+y=([0-9]+), xy=([0-9]+)',t).groups());return (S*S-2*P)/(P*P)
  if f=='inverse_function_domain':
   a,b,u,v=map(F,re.search(r'f\(x\)=([0-9]+)\+√\(x−([0-9]+)\).*g\(([0-9]+)\)\+g\(([0-9]+)\)',t).groups());return (u-a)**2+(v-a)**2+2*b
 if s=='informatics':
  if f=='binary_conversion':return int(re.search(r'Екілік ([01]+)',t)[1],2)
  if f=='loop_count':a,b=map(int,re.search(r'range\(([0-9]+), ([0-9]+)\)',t).groups());return b-a
  if f=='storage_bytes':return n[0]*1024
  if f=='array_index':return n[2]-n[0]
  if f=='filtered_loop':a,b=map(int,re.search(r'range\(([0-9]+),([0-9]+)\)',t).groups());return sum(x for x in range(a,b) if x%2==0)
  if f=='nested_loop':return n[0]*n[1]
  if f=='sql_group_total':return n[0]*n[1]
  if f=='network_overhead':return n[0]*8*F(5,4)/n[1]
  if f=='binary_search_steps':return round(math.log2(float(n[0])))
  if f=='string_slice_length':a,b,step=map(int,re.search(r'text\[([0-9]+):([0-9]+):([0-9]+)\]',t).groups());return len(range(a,b,step))
  if f=='image_depth':return n[0]*n[1]*n[2]/8
  if f=='function_composition':
   a=int(re.search(r'2\*x\+([0-9]+)',t)[1]);b=int(re.search(r'g\(f\(([0-9]+)\)\)',t)[1]);return (2*b+a)**2-(2*b*b+a)
  if f=='recursion_recurrence':
   k=int(re.search(r'F\(([0-9]+)\)−F',t)[1]);a,b=0,1
   for _ in range(k-1):a,b=b,a+b
   return a
  if f=='graph_paths':
   a,b,c,d=map(int,re.findall(r'→[BCD] ([0-9]+)',t));return a*c+b*d
  if f=='graph_shortest':
   weights=list(map(int,re.findall(r'=([0-9]+)',t)));ab,bd,ac,cd,bc=weights;return min(ab+bd,ac+cd,ab+bc+cd,ac+bc+bd)
  if f=='nested_triangle_sum':N=int(re.search(r'range\(1,([0-9]+)\)',t)[1]);return sum(sum(range(1,i+1)) for i in range(1,N))
  if f=='stable_sort_inversions':v=ast.literal_eval(re.search(r'тізім:? (\[[^\]]+\])',t,re.IGNORECASE)[1]);return sum(v[i]>v[j] for i in range(len(v)) for j in range(i+1,len(v)))
  if f=='sql_join_cardinality':return n[0]*n[1]*n[2]
  if f=='compressed_transmission':return n[0]*F(40,100)*8/(n[2]*F(80,100))
  if f=='prefix_sum_update':v=ast.literal_eval(re.search(r'A=(\[[^\]]+\])',t)[1]);inc=int(re.search(r'A\[1\]-ге ([0-9]+)',t)[1]);v[1]+=inc;return sum(v[1:4])
  if f=='search_then_slice':a,b=map(int,re.search(r'range\(([0-9]+),([0-9]+)\)',t).groups());return [x for x in range(a,b) if x%3==0][-1]
  if f=='file_record_budget':a,b=map(F,re.search(r'Жазбада ([0-9]+).*Файлға ([0-9]+) байт',t).groups());return b//(4*a+8)
 return None

def run():
 checked=[];mismatches=[];parse_errors=[]
 for path in (ROOT/'miniapp/data').glob('*.json'):
  if path.stem in ['materials','catalog']:continue
  for q in json.loads(path.read_text()):
   try:expected=oracle(q)
   except Exception as e:parse_errors.append({'id':q['id'],'family':q['family'],'error':str(e)});continue
   if expected is None:continue
   answer=[o['text'] for o in q['options'] if o['id'] in q['correctAnswers']]
   try:good=len(answer)==1 and math.isclose(float(F(answer[0].replace(',','.'))),float(expected),rel_tol=1e-9,abs_tol=1e-8)
   except:good=False
   checked.append(q['id'])
   if not good:mismatches.append({'id':q['id'],'family':q['family'],'expected':str(expected),'answer':answer,'text':q['text']})
 result={'checked':len(checked),'bySubject':dict(collections.Counter(i.split('_v3_')[0] for i in checked)),'mismatches':mismatches,'parseErrors':parse_errors,'checkedIds':checked,'scope':'Independent parsing of numeric questions and shared datasets only. Unhandled families and semantic humanities review are not certified by this check.'}
 (ROOT/'reports/content-v3-independent-check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print(json.dumps({k:v for k,v in result.items() if k!='checkedIds'},ensure_ascii=False,indent=2))
 return result
if __name__=='__main__':
 result=run()
 raise SystemExit(bool(result['mismatches'] or result['parseErrors']))
