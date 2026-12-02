"""Access, attestation and replay fixtures for shared tests and marathon progress."""
import copy,datetime,json,pathlib
P='/databases/(default)/documents/'
NOW='2026-11-17T10:00:00Z'; U='alice'; G='11111111-1111-4111-8111-111111111111'; R='22222222-2222-4222-8222-222222222222'
DAY=int((datetime.datetime.fromisoformat(NOW.replace('Z','+00:00')).timestamp()+18000)//86400)
def mocks(old=None,after=None):
 out=[]
 for path,data in (old or {}).items():
  out += [{'function':'exists','args':[{'exactValue':P+path}],'result':{'value':True}},{'function':'get','args':[{'exactValue':P+path}],'result':{'value':{'data':data}}}]
 out.append({'function':'exists','args':[{'anyValue':{}}],'result':{'value':False}})
 for path,data in (after or {}).items():out.append({'function':'getAfter','args':[{'exactValue':P+path}],'result':{'value':{'data':data}}})
 return out
def case(label,path,method='create',data=None,old=None,after=None,expect='ALLOW',uid=U,claims=None):
 request={'path':P+path,'method':method,'time':NOW,'auth':{'uid':uid,'token':{'telegram':True,**(claims or {})}}}
 if data is not None:request['resource']={'data':data}
 c={'label':'Training: '+label,'expectation':expect,'request':request,'functionMocks':mocks(old,after)}
 if old and path in old:c['resource']={'data':old[path]}
 return c
def mutate(c,label,change,expect='DENY'):
 c=copy.deepcopy(c);c['label']='Training: '+label;c['expectation']=expect;change(c);return c
C=[];room='challenges/'+R;group='studyGroups/'+G;player=room+'/players/alice'
r={'kind':'duel','title':'Дуэль','subject':'mathematics','questionIds':['q'+str(i) for i in range(10)],'hostUid':U,'guestUid':'','groupId':'','doneUids':[],'createdAt':NOW,'expiresAt':'2026-11-24T09:59:00Z'}
p={'nickname':'Aruzhan','joinedAt':NOW}
c=case('duel create pairs host identity',room,data=r,after={player:p});C.append(c)
C.append(mutate(c,'duplicate questions denied',lambda c:c['request']['resource']['data'].update(questionIds=['q']*10)))
C.append(mutate(c,'cannot create for another owner',lambda c:c['request']['resource']['data'].update(hostUid='bob')))
C.append(mutate(c,'room answers cannot be stored',lambda c:c['request']['resource']['data'].update(answers={'q1':'A'})))
C.append(mutate(c,'duel needs paired player',lambda c:c.update(functionMocks=mocks())))
c=case('first guest claims only open slot',room,'update',{**r,'guestUid':'bob'},old={room:r},after={room+'/players/bob':p},uid='bob');C.append(c)
C.append(mutate(c,'third person cannot replace guest',lambda c:c.update(resource={'data':{**r,'guestUid':'charlie'}})))
C.append(mutate(c,'host cannot occupy guest slot',lambda c:c['request']['auth'].update(uid=U)))
C.append(mutate(c,'guest cannot change questions',lambda c:c['request']['resource']['data'].update(questionIds=['fake']*10)))
joined={**r,'guestUid':'bob'};res={'score':7,'maximum':10,'seconds':60,'day':DAY,'nickname':'Aruzhan','finishedAt':NOW};start={'nickname':'Aruzhan','startedAt':'2026-11-17T09:59:00Z'}
claims={'training_committed':True,'training_id':R,'training_kind':'challenge','training_score':7,'training_max':10,'training_seconds':60,'training_day':DAY,'training_name':'Aruzhan'}
c=case('server score written once to own result',room+'/results/alice',data=res,old={room:joined,room+'/starts/alice':start,room+'/answers/alice':{'answers':['A']*10}},after={room:{**joined,'doneUids':[U]}},claims=claims);C.append(c)
C.append(mutate(c,'unattested client scores denied',lambda c:c['request']['auth'].update(token={'telegram':True})))
C.append(mutate(c,'attested score cannot be increased',lambda c:c['request']['resource']['data'].update(score=10)))
C.append(mutate(c,'result cannot contain raw answers',lambda c:c['request']['resource']['data'].update(answers={'q1':['A']})))
C.append(mutate(c,'result cannot be edited',lambda c:c['request'].update(method='update')))
C.append(mutate(c,'room attestation cannot be reused in another room',lambda c:c['request']['auth']['token'].update(training_id=G)))
C.append(mutate(c,'result must arrive within timed window',lambda c:c.update(functionMocks=mocks({room:joined,room+'/starts/alice':{**start,'startedAt':'2026-11-17T08:00:00Z'}},{room:{**joined,'doneUids':[U]}}))))
for label,uid,path,old,expect in [
 ('owner can read own sealed score',U,room+'/results/alice',{room:joined},'ALLOW'),
 ('rival cannot read before both finish','bob',room+'/results/alice',{room:joined,room+'/results/alice':res},'DENY'),
 ('rival can read after both finish','bob',room+'/results/alice',{room:joined,room+'/results/alice':res,room+'/results/bob':res},'ALLOW'),
 ('outsider cannot read completed scores','charlie',room+'/results/alice',{room:joined,room+'/results/alice':res,room+'/results/bob':res},'DENY')]:C.append(case(label,path,'get',old=old,expect=expect,uid=uid))
c=case('room completion only appends own confirmed result',room,'update',{**joined,'doneUids':[U]},old={room:joined},after={room+'/results/alice':res});C.append(c)
C.append(mutate(c,'cannot mark rival complete',lambda c:c['request']['resource']['data'].update(doneUids=['bob'])))
C.append(mutate(c,'cannot mark self complete without result',lambda c:c.update(functionMocks=mocks({room:joined}))))
g={'title':'11A','ownerUid':U,'joinOpen':True,'createdAt':NOW}
c=case('owner creates group',group,data=g);C.append(c)
C.append(case('membership requires open group',group+'/members/bob',data=p,after={group:g},uid='bob'))
C.append(case('closed group cannot be joined',group+'/members/bob',data=p,after={group:{**g,'joinOpen':False}},uid='bob',expect='DENY'))
C.append(case('outsider cannot list group members',group+'/members/bob','list',old={group:g},uid='bob',expect='DENY'))
C.append(case('member can list own group',group+'/members/bob','list',old={group:g,group+'/members/bob':p},uid='bob'))
C.append(case('only owner closes joining',group,'update',{**g,'joinOpen':False},old={group:g},uid='bob',expect='DENY'))
a={**r,'kind':'assignment','groupId':G};C.append(case('owner creates paired common assignment',room,data=a,old={group:g},after={group+'/assignments/'+R:{'createdAt':NOW}}))
C.append(case('student cannot assign test',room,data={**a,'hostUid':'bob'},old={group:g,group+'/members/bob':p},after={group+'/assignments/'+R:{'createdAt':NOW}},uid='bob',expect='DENY'))
D=str(DAY);ds='members/alice/dailyStarts/'+D;dr='members/alice/dailyResults/'+D;pr='members/alice/growth/progress';event='members/alice/coinEvents/marathon_'+D;wallet='members/alice/coins/wallet'
daily={'questionIds':['q'+str(i) for i in range(5)],'createdAt':NOW};result={k:v for k,v in res.items() if k!='nickname'};dc={**claims,'training_id':D,'training_kind':'daily'}
C.append(case('daily questions frozen on current Almaty day',ds,data=daily))
C.append(case('another day cannot be preclaimed',ds+'0',data=daily,expect='DENY'))
C.append(case('daily question selection cannot be replaced',ds,'update',daily,expect='DENY'))
prog={'days':1,'lastDay':DAY,'updatedAt':NOW}
C.append(case('daily result paired with progress and attestation',dr,data=result,old={ds:{**daily,'createdAt':'2026-11-17T09:59:00Z'},'members/alice/dailyAnswers/'+D:{'answers':['A']*5}},after={pr:prog},claims=dc))
C.append(case('daily result requires attestation',dr,data=result,old={ds:daily},after={pr:prog},expect='DENY'))
c=case('first day counted from paired immutable result',pr,data=prog,after={dr:result});C.append(c)
C.append(mutate(c,'counter cannot jump seven days',lambda c:c['request']['resource']['data'].update(days=7)))
C.append(mutate(c,'progress requires result',lambda c:c.update(functionMocks=mocks())))
oldprog={'days':6,'lastDay':DAY-3,'updatedAt':'2026-11-14T10:00:00Z'};seventh={**prog,'days':7};bonus={'kind':'marathon','delta':30,'sourceId':D,'createdAt':NOW};w={'balance':30,'earned':30,'spent':0,'lastEventId':'marathon_'+D,'updatedAt':NOW}
C.append(case('seventh completed day requires bonus even after gap',pr,'update',seventh,old={pr:oldprog},after={dr:result,event:bonus,wallet:{'lastEventId':'marathon_'+D}}))
C.append(case('seventh day cannot skip coin ledger',pr,'update',seventh,old={pr:oldprog},after={dr:result},expect='DENY'))
C.append(case('same day cannot increment again',pr,'update',seventh,old={pr:{**oldprog,'lastDay':DAY}},after={dr:result,event:bonus},expect='DENY'))
C.append(case('seventh day mints exactly thirty once',event,data=bonus,old={pr:oldprog},after={pr:seventh,dr:result,wallet:w}))
C.append(case('day six does not mint bonus',event,data=bonus,old={pr:{**oldprog,'days':5}},after={pr:{**seventh,'days':6},dr:result,wallet:w},expect='DENY'))
C.append(case('marathon wallet earned counter includes bonus',wallet,data=w,after={event:bonus}))
C.append(case('student can leave group',group+'/members/bob','delete',old={group:g,group+'/members/bob':p},uid='bob'))
C.append(case('cannot remove another member',group+'/members/bob','delete',old={group:g,group+'/members/bob':p},uid=U,expect='DENY'))
C.append(case('owner remains responsible for group',group+'/members/alice','delete',old={group:g,group+'/members/alice':p},expect='DENY'))
answer_path=room+'/answers/'+U
answer_data={'createdAt':NOW,'answers':['A']*10}
answer_old={room:joined,room+'/starts/alice':start}
c=case('challenge answers may be committed once by their owner',answer_path,data=answer_data,old=answer_old)
C.append(c)
C.append(mutate(c,'challenge answers cannot be replaced',lambda c:c['request'].update(method='update')))
C.append(mutate(c,'rival cannot read private answers',lambda c:c['request'].update(method='get',auth={'uid':'bob','token':{'telegram':True}})))
C.append(case('old training tokens cannot publish scores',room+'/results/alice',data=res,
 old={**answer_old,answer_path:answer_data},after={room:{**joined,'doneUids':[U]}},
 claims={k:v for k,v in claims.items() if k!='training_committed'},expect='DENY'))
C.append(case('new signature requires a stored submission',room+'/results/alice',data=res,
 old=answer_old,after={room:{**joined,'doneUids':[U]}},claims=claims,expect='DENY'))
duel_counter='members/alice/duelDays/'+D
duel_start=room+'/starts/alice'
duel_data={'startedAt':NOW,'nickname':'Aruzhan'}
expiry=int(datetime.datetime.fromisoformat('2026-12-17T10:00:00+00:00').timestamp()*1000)
plans=[('free',1,{}),('plus',5,{'plan_tier':'plus','plan_limit':5}),('pro',10,{'plan_tier':'pro','plan_limit':10})]
for label,limit,attestation in plans:
 if attestation:attestation={**attestation,'plan_until':expiry,'plan_day':DAY}
 for slot in [limit,limit+1]:
  old={room:joined}
  if slot>1:old[duel_counter]={'used':slot-1}
  value={'used':slot,'lastDuelId':R,'updatedAt':NOW}
  expected='ALLOW' if slot<=limit else 'DENY'
  C.append(case(label+' duel start at '+str(slot),duel_start,data=duel_data,old=old,
                after={duel_counter:value},claims=attestation,expect=expected))
  C.append(case(label+' duel counter at '+str(slot),duel_counter,'update' if slot>1 else 'create',
                data=value,old=old,after={duel_start:duel_data},claims=attestation,expect=expected))
C.append(case('duel start requires its paired daily slot',duel_start,data=duel_data,old={room:joined},expect='DENY'))
C.append(case('study group assignment does not spend a duel',duel_start,data=duel_data,
              old={room:{**r,'kind':'assignment','groupId':G},group+'/members/alice':p}))
purchase='members/alice/purchases/TP-ABCDEFGH'
pack={'packageId':'duel5','quantity':0,'amountKzt':200}
ticket='TP-ABCDEFGH_4'
ticket_path='members/alice/duelTicketUses/'+ticket
ticket_use={'duelId':R,'usedAt':NOW}
ticket_start={**duel_data,'ticketId':ticket}
ticket_old={room:joined,duel_counter:{'used':1},purchase:pack}
C.append(case('duel start can pair an unused ticket after the quota',duel_start,data=ticket_start,
              old=ticket_old,after={ticket_path:ticket_use}))
C.append(case('confirmed duel ticket is spent in the same transaction as the new start',ticket_path,data=ticket_use,
              old=ticket_old,after={duel_start:ticket_start}))
C.append(case('ticket cannot be spent before the daily quota',ticket_path,data=ticket_use,
              old={room:joined,purchase:pack},after={duel_start:ticket_start},expect='DENY'))
C.append(case('Plus quota is recognized before allowing a paid duel',ticket_path,data=ticket_use,
              old=ticket_old,after={duel_start:ticket_start},claims={**plans[1][2],'plan_until':expiry,'plan_day':DAY},expect='DENY'))
C.append(case('a paid start cannot reuse a consumed ticket',duel_start,data=ticket_start,
              old={**ticket_old,ticket_path:ticket_use},after={ticket_path:ticket_use},expect='DENY'))
C.append(case('a ticket spend cannot be erased',ticket_path,'delete',
              old={ticket_path:ticket_use},expect='DENY'))
C.append(case('a paid start requires its paired ticket spend',duel_start,data=ticket_start,old=ticket_old,expect='DENY'))
C.append(case('a ticket spend requires a paired start with the same ticket',ticket_path,data=ticket_use,
              old=ticket_old,after={duel_start:{**ticket_start,'ticketId':'TP-ABCDEFGH_3'}},expect='DENY'))
C.append(case('a pack cannot supply a ticket outside its quoted quantity',ticket_path[:-1]+'5',data=ticket_use,
              old=ticket_old,after={duel_start:{**ticket_start,'ticketId':'TP-ABCDEFGH_5'}},expect='DENY'))
C.append(case('a different product cannot supply duel tickets',ticket_path,data=ticket_use,
              old={**ticket_old,purchase:{'quantity':5,'amountKzt':800}},after={duel_start:ticket_start},expect='DENY'))
C.append(case('a different account cannot spend this ticket',ticket_path,data=ticket_use,
              old=ticket_old,after={duel_start:ticket_start},uid='bob',expect='DENY'))
C.append(case('a different account cannot read ticket usage',ticket_path,'get',
              old={ticket_path:ticket_use},uid='bob',expect='DENY'))
C.append(case('a daily slot cannot be paired with a paid start',duel_counter,'create',
              data={'used':1,'lastDuelId':R,'updatedAt':NOW},old={room:joined,purchase:pack},
              after={duel_start:ticket_start},expect='DENY'))
pathlib.Path('miniapp/tests/growth-rules-cases.json').write_text(json.dumps(C,ensure_ascii=False,indent=2)+'\n');print(len(C),'growth rule cases')
