from core import *
import re,itertools,random

def kazakh_facts():
 raw=(ROOT/'scripts/seed_questions/history_generator.dart').read_text();out=[]
 pattern=r"_HistoryFact\(\s*'([^']+)',\s*'([^']+)',\s*(-?[0-9]+),\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'\)"
 for topic,label,order,actor,event,meaning in re.findall(pattern,raw):
  # Broad eras and date ranges are not converted into falsely precise dates.
  if re.fullmatch(r'[0-9]{3,4} жыл',label) or re.fullmatch(r'[0-9]{4} жылғы .+',label):
   # A precise calendar date is still an exact year. Do not drop Independence-era history.
   event=event.replace('1916 жылғы ұлт-азаттық көтерілістің','Ұлт-азаттық көтерілістің').replace('EXPO-2017 көрмесі','халықаралық EXPO көрмесі').replace('қолданыстағы Конституция','Қазақстан Республикасының Конституциясы')
   if int(order)==1995:
    event='Тәуелсіз Қазақстанның екінші Конституциясы республикалық референдумда қабылданды'
   out.append(dict(topic=topic,year=int(order),event=event,actor=actor,meaning=meaning))
 return out
WORLD=[(1215,'Англияда Еркіндіктердің ұлы хартиясы қабылданды'),(1453,'Осман әскерлері Константинопольді алды'),(1492,'Колумбтың Атлант мұхиты арқылы алғашқы экспедициясы Америкаға жетті'),(1517,'Мартин Лютердің 95 тезисі жарияланды'),(1648,'Вестфаль бейбітшілік келісімдері жасалды'),(1776,'АҚШ Тәуелсіздік декларациясын қабылдады'),(1789,'Ұлы француз революциясы басталды'),(1815,'Вена конгресі аяқталды'),(1848,'Еуропаның бірқатар елінде революциялар өрбіді'),(1861,'Ресей империясында басыбайлылық құқықты жою туралы манифест жарияланды'),(1914,'Бірінші дүниежүзілік соғыс басталды'),(1918,'Бірінші дүниежүзілік соғыстың батыс майданында бітім жасалды'),(1919,'Версаль бейбітшілік шартына қол қойылды'),(1920,'Ұлттар Лигасы ресми жұмысын бастады'),(1922,'Кеңес Одағы құрылды'),(1929,'АҚШ қор нарығының күйреуі Ұлы тоқыраудың басталуымен ұштасты'),(1939,'Екінші дүниежүзілік соғыс басталды'),(1945,'Біріккен Ұлттар Ұйымының Жарғысы күшіне енді'),(1948,'Адам құқықтарының жалпыға бірдей декларациясы қабылданды'),(1949,'Қытай Халық Республикасы жарияланды'),(1957,'Рим шарттарына қол қойылды'),(1961,'Юрий Гагарин адамның алғашқы ғарыш сапарын жасады'),(1969,'Аполлон-11 экипажы Айға қонды'),(1989,'Берлин қабырғасының ашылуы басталды'),(1991,'Кеңес Одағы өмір сүруін тоқтатты'),(1992,'Маастрихт шартына қол қойылды'),(1993,'Еуропалық Одақ туралы Маастрихт шарты күшіне енді'),(1994,'Оңтүстік Африка Республикасында жалпыға бірдей көпнәсілді ұлттық сайлау өтті'),(2002,'Еуро банкноттары мен монеталары айналысқа енгізілді'),(2015,'Париж климат келісімі қабылданды')]
WORLDF=[dict(topic='international_relations' if y>=1914 else 'modern_history' if y>=1648 else 'medieval_history',year=y,event=e,actor='',meaning='Оқиға халықаралық саяси және қоғамдық өзгерістерді хронологиялық талдауда қолданылады.') for y,e in WORLD]

def facts(subject):return kazakh_facts() if subject=='history' else WORLDF

def distinct_year_sample(fs,count,r):
 # Chronological order must be unambiguous at the precision shown to the learner.
 groups={}
 for f in fs:groups.setdefault(f['year'],[]).append(f)
 return [r.choice(groups[y]) for y in r.sample(list(groups),count)]

def history_single(subject,level,k):
 fs=facts(subject);r=random.Random(f'{subject}/{level}/{k}');chosen=distinct_year_sample(fs,4,r);a,b,c,d=chosen
 if level=='easy':
  wrong=[str(f['year']) for f in r.sample([f for f in fs if f['year']!=a['year']],min(6,len(fs)-1))]
  return item(subject,'historical_date',level,a['event']+'. Оқиғаның жылын таңдаңыз.',str(a['year']),wrong,f"Оқиға {a['year']} жылы болды. {a['meaning']}",a['topic'])
 if level=='medium':
  a,b=sorted([a,b],key=lambda f:f['year']);gap=b['year']-a['year']
  return scalar(subject,'chronology_comparison',level,f"«{a['event']}» және «{b['event']}» оқиғаларының арасында неше жыл бар?",gap,f"Алдымен даталарды анықтаймыз: {a['year']} және {b['year']}. Айырмасы {b['year']}−{a['year']}={gap}.",a['topic'])
 # All dated facts are selected without dates in the prompt; sequence and interval both constrain answer.
 ordered=sorted(chosen[:3],key=lambda f:f['year']);label=lambda f:str(chosen[:3].index(f)+1);answer=f"{' → '.join(label(f) for f in ordered)}; аралығы {ordered[-1]['year']-ordered[0]['year']} жыл"
 variants=[]
 for perm in itertools.permutations(ordered):
  if list(perm)!=ordered:variants.append(' → '.join(label(f) for f in perm)+f"; аралығы {ordered[-1]['year']-ordered[0]['year']} жыл")
 # Both the order and interval must matter: retain a wrong interval with the
 # correct order among the three alternatives actually displayed.
 variants=[variants[0],variants[-1],' → '.join(label(f) for f in ordered)+f"; аралығы {ordered[-1]['year']-ordered[0]['year']+1} жыл"]
 return item(subject,'chronology_and_interval',level,'Үш оқиғаның дұрыс хронологиялық реті мен бірінші–соңғы оқиға арасындағы жыл санын бірге көрсетіңіз:\n'+'\n'.join(f"{i+1}) {f['event']}" for i,f in enumerate(chosen[:3])),answer,variants,'Даталар: '+'; '.join(f"{f['event']} — {f['year']}" for f in ordered)+f". Аралық {ordered[-1]['year']-ordered[0]['year']} жыл.",ordered[0]['topic'],rationale='Үш тарихи датаны еске түсіру, оқиғаларды реттеу және уақыт аралығын бір қорытындыда тексеру.')

def history_multi(subject,level,k):
 fs=facts(subject);r=random.Random(f'{subject}multi{k}{level}');chosen=distinct_year_sample(fs,6,r);pairs=list(zip(chosen[::2],chosen[1::2]));truths=[];falses=[]
 true_pairs=set(r.sample(range(3),1+k%3))
 for pair_index,(a,b) in enumerate(pairs):
  first,second=sorted([a,b],key=lambda f:f['year']);gap=second['year']-first['year'];i=chosen.index(first)+1;j=chosen.index(second)+1
  correct=f'{i} → {j}; аралығы {gap} жыл'
  reversed_order=f'{j} → {i}; аралығы {gap} жыл'
  if pair_index in true_pairs:
   truths.append(correct);falses.append(reversed_order if r.choice([True,False]) else f'{i} → {j}; аралығы {gap+1} жыл')
  else:falses.extend([reversed_order,f'{i} → {j}; аралығы {gap+1} жыл'])
 prompt='Нөмірленген оқиғалардың реті мен уақыт аралығы бірдей дұрыс болатын тұжырымдарды таңдаңыз. Әр жұптың екі нұсқасын жеке тексеріңіз.\n'+'\n'.join(f"{i+1}) {f['event']}" for i,f in enumerate(chosen))
 return statements(subject,'historical_relations',level,prompt,truths,falses,'\n'.join(f"{i+1}) {f['year']} жыл: {f['event']}." for i,f in enumerate(chosen)),chosen[0]['topic'])

def history_matching(subject,level,k):
 fs=facts(subject);r=random.Random(f'{subject}match{k}{level}');a,b,c,d=distinct_year_sample(fs,4,r)
 if level=='medium':return pair_item(subject,'historical_matching',level,f"Оқиғаларды жылдарымен сәйкестендіріңіз.\n1) {a['event']}\n2) {b['event']}",a['year'],b['year'],c['year'],d['year'],f"1) {a['year']} жыл; 2) {b['year']} жыл.",a['topic'])
 gap1=abs(a['year']-b['year']);gap2=abs(c['year']-d['year'])
 return pair_item(subject,'historical_interval_matching',level,f"Оқиға жұптарының уақыт аралықтарын сәйкестендіріңіз.\n1) {a['event']} / {b['event']}\n2) {c['event']} / {d['event']}",gap1,gap2,gap1+1,gap2+2,f"1) |{a['year']}−{b['year']}|={gap1}; 2) |{c['year']}−{d['year']}|={gap2}.",a['topic'])

def context_history(subject,k):
 fs=facts(subject);r=random.Random(f'{subject}ctx{k}');chosen=sorted(distinct_year_sample(fs,5,r),key=lambda f:f['year']);cid=f'{subject}_timeline_{k:04d}'
 context='Мұражай зерттеушісі экспозицияға бес оқиға іріктеді. Төменде жылдар мен оқиғалар хронологиялық кесте ретінде берілген. Уақыт аралығын есептегенде күн мен ай айырмасы ескерілмейді. Экспозицияның міндеті — іріктелген оқиғаларды уақыт жағынан салыстыруға мүмкіндік беру.\n'+'\n'.join(f"{f['year']} — {f['event']}" for f in chosen)+'\nКестеде оқиғалардың атауы мен жылы көрсетілген. Зерттеуші қатысушылардың уәждері, құжаттардың мазмұны немесе оқиғалардың туындау тетіктері туралы қосымша дерек бермеген. Салыстыруда тек бірдей өлшемді жылдарды пайдаланыңыз.'
 years=[f['year'] for f in chosen];gaps=[years[i+1]-years[i] for i in range(4)]
 tasks=[('Ең соңғы және ең алғашқы оқиға арасында неше жыл бар?',years[-1]-years[0],f'{years[-1]}−{years[0]}={years[-1]-years[0]}.'),('Кестедегі бес жылдық деректің медианасы қандай?',years[2],f'Реттелген бес мәннің ортасындағы үшінші мән {years[2]}.'),('Қатар тұрған оқиғалардың ең үлкен және ең кіші аралығының айырмасы?',max(gaps)-min(gaps),f'Аралықтар {gaps}. max−min={max(gaps)-min(gaps)}.'),('Бірінші–үшінші аралықтан үшінші–бесінші аралық неше жылға артық? Теріс сан кем екенін көрсетеді.',(years[4]-years[2])-(years[2]-years[0]),f'({years[4]}−{years[2]})−({years[2]}−{years[0]})={(years[4]-years[2])-(years[2]-years[0])}.'),('Ортадағы үш оқиғаның орташа жылы қандай? Бөлшекті қысқартылған түрде беріңіз.',Fraction(sum(years[1:4]),3),f'({years[1]}+{years[2]}+{years[3]})/3={fmt(Fraction(sum(years[1:4]),3))}.')]
 for j,(t,v,e) in enumerate(tasks):
  if j==4:
   item(subject,'timeline_evidence_limits','hard','Тек осы кестенің дерегімен қай тұжырымды негіздеуге болмайды?',f"{years[0]} жылғы оқиға {years[4]} жылғы оқиғаның тікелей себебі болды",[f"{years[0]} жылғы оқиға {years[2]} жылғы оқиғадан бұрын болды",f"Алғашқы және соңғы оқиға арасында {years[4]-years[0]} жыл бар",f"Ең соңғы оқиға {years[4]} жылы болды"],'Уақыттық рет пен аралық кестеден анықталады. Ал тікелей себеп-салдар байланысын негіздеу үшін әрекет тетіктері мен қосымша дерек қажет.',chosen[j]['topic'],kind='contextSingle',context=context,context_id=cid,context_size=5,position=j,rationale='Уақыттық реттілік пен себептілік туралы тұжырымды ажырату, дерек шегін бағалау.')
  else:scalar(subject,'timeline_analysis','medium' if j<2 else 'hard',t,v,e,chosen[j]['topic'],kind='contextSingle',context=context,context_id=cid,context_size=5,position=j)
