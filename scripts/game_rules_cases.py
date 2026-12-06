"""Immutable quiz answers, server rewards and the combined daily/marathon ledger."""
import pathlib,json,datetime,copy
exec(pathlib.Path('scripts/growth_rules_cases.py').read_text().split('C=[];')[0])
NOW='2026-11-20T10:00:00Z';MS=int(datetime.datetime.fromisoformat(NOW.replace('Z','+00:00')).timestamp()*1000);DAY=(MS+18000000)//86400000;D=str(DAY);B='members/alice/';W=B+'coins/wallet';E=B+'coinEvents/';S=B+'quizStarts/'+D;A=B+'quizAnswers/'+D;R=B+'quizResults/'+D;PTH=B+'growth/progress';DR=B+'dailyResults/'+D
C=[];start={'questions':[{'id':'q'+str(i),'text':'Task','options':[]} for i in range(10)],'payload':'sealed-fake','issuedAt':MS-20000,'startedAt':NOW};startclaims={'quiz_day':DAY,'quiz_payload':'sealed-fake','quiz_issued':MS-20000}
x=case('sealed server start can be created once',S,data=start,claims=startclaims);C.append(x)
C.append(mutate(x,'client-only start without attestation denied',lambda c:c['request']['auth'].update(token={'telegram':True})))
C.append(mutate(x,'start seal cannot be substituted',lambda c:c['request']['resource']['data'].update(payload='tampered')))
C.append(mutate(x,'start timer cannot be edited',lambda c:c['request']['resource']['data'].update(issuedAt=MS)))
C.append(mutate(x,'a started daily quiz cannot restart',lambda c:c['request'].update(method='update')))
C.append(mutate(x,'another account cannot create the start',lambda c:c['request']['auth'].update(uid='bob')))
answers={'answers':['A']*6+[None]*4,'createdAt':NOW}
x=case('answers commit once before any grading',A,data=answers,old={S:start});C.append(x)
C.append(mutate(x,'answers cannot change after submission',lambda c:c['request'].update(method='update')))
C.append(mutate(x,'answers cannot be deleted for another attempt',lambda c:c['request'].update(method='delete')))
C.append(mutate(x,'invalid option denied',lambda c:c['request']['resource']['data'].update(answers=['Z']*10)))
C.append(mutate(x,'wrong answer count denied',lambda c:c['request']['resource']['data'].update(answers=['A'])))
C.append(mutate(x,'answer commit needs real start',lambda c:c.update(functionMocks=mocks())) )
C.append(mutate(x,'expired start cannot accept answers',lambda c:c.update(functionMocks=mocks({S:{**start,'issuedAt':MS-400000}}))))
C.append(mutate(x,'finished quiz cannot recommit answers',lambda c:c.update(functionMocks=mocks({S:start,R:{'score':6}}))))
result={'score':6,'maximum':10,'coins':5,'seconds':20,'createdAt':NOW};claim={'quiz_day':DAY,'quiz_score':6,'quiz_coins':5,'quiz_seconds':20};event={'kind':'quiz','delta':5,'sourceId':D,'createdAt':NOW};wallet={'balance':5,'earned':5,'spent':0,'lastEventId':'quiz_'+D,'updatedAt':NOW}
x=case('server result pairs points and wallet',R,data=result,old={S:start,A:answers},after={E+'quiz_'+D:event,W:wallet},claims=claim);C.append(x)
C.append(mutate(x,'score cannot be inflated',lambda c:c['request']['resource']['data'].update(score=10)))
C.append(mutate(x,'points cannot be inflated',lambda c:c['request']['resource']['data'].update(coins=50)))
C.append(mutate(x,'client result without signed score denied',lambda c:c['request']['auth'].update(token={'telegram':True})))
C.append(mutate(x,'result requires already committed answers',lambda c:c.update(functionMocks=mocks({S:start},{E+'quiz_'+D:event,W:wallet}))))
C.append(mutate(x,'winning result requires ledger',lambda c:c.update(functionMocks=mocks({S:start,A:answers}))))
C.append(mutate(x,'result cannot be rewritten',lambda c:c['request'].update(method='update')))
C.append(mutate(x,'yesterday attestation cannot earn today',lambda c:c['request']['auth']['token'].update(quiz_day=DAY-1)))
C.append(case('low score finalizes with no points',R,data={**result,'score':5,'coins':0},old={S:start,A:answers},claims={**claim,'quiz_score':5,'quiz_coins':0}))
C.append(case('quiz reward is exactly five and requires new verified result',E+'quiz_'+D,data=event,after={R:result,W:wallet}))
C.append(case('quiz reward cannot be replayed after result',E+'quiz_'+D,data=event,old={R:result},after={R:result,W:wallet},expect='DENY'))
C.append(case('wallet earned count includes quiz reward',W,data=wallet,after={E+'quiz_'+D:event}))
C.append(case('private answer list cannot be read by another user',A,'get',old={A:answers},uid='bob',expect='DENY'))
daily={'day':DAY,'finishedAt':NOW};progress={'days':1,'lastDay':DAY,'updatedAt':NOW};de={'kind':'daily','delta':5,'sourceId':D,'createdAt':NOW};dw={**wallet,'lastEventId':'daily_'+D}
x=case('daily five gives five points from immutable result',E+'daily_'+D,data=de,after={DR:daily,PTH:progress,W:dw});C.append(x)
C.append(mutate(x,'daily points need a result',lambda c:c.update(functionMocks=mocks(after={PTH:progress,W:dw}))))
C.append(mutate(x,'regular day cannot claim marathon bonus',lambda c:c['request']['resource']['data'].update(delta=35)))
oldp={'days':6,'lastDay':DAY-1};newp={**progress,'days':7};bonus={**de,'delta':35};bw={**dw,'balance':35,'earned':35}
C.append(case('seventh day combines five daily and thirty marathon points',E+'daily_'+D,data=bonus,old={PTH:oldp},after={DR:daily,PTH:newp,W:bw}))
C.append(case('new seventh-day progress accepts combined event',PTH,'update',newp,old={PTH:oldp},after={DR:daily,E+'daily_'+D:bonus,W:bw}))
C.append(case('combined daily event increments earned exactly thirty five',W,data=bw,after={E+'daily_'+D:bonus}))
C.append(case('spendable balance cannot exceed paired award',W,data={**bw,'balance':350},after={E+'daily_'+D:bonus},expect='DENY'))
extra_id=D+'_2'
extra_start,extra_answers,extra_result=S+'_2',A+'_2',R+'_2'
extra_claim={**startclaims,'quiz_attempt':extra_id,'quiz_access_until':MS+60000}
C.append(case('additional quiz uses its own signed slot',extra_start,data=start,claims=extra_claim))
C.append(case('first quiz authorization cannot start an extra quiz',extra_start,data=start,claims=startclaims,expect='DENY'))
C.append(case('expired extra quiz grant cannot start',extra_start,data=start,claims={**extra_claim,'quiz_access_until':MS-1},expect='DENY'))
C.append(case('extra quiz accepts immutable answers',extra_answers,data=answers,old={extra_start:start}))
C.append(case('additional quiz finalizes without tokens',extra_result,data={**result,'coins':0},
              old={extra_start:start,extra_answers:answers},claims={**claim,'quiz_coins':0,'quiz_attempt':extra_id}))
C.append(case('additional quiz cannot mint the daily reward',extra_result,data=result,
              old={extra_start:start,extra_answers:answers},claims={**claim,'quiz_attempt':extra_id},
              after={E+'quiz_'+extra_id:{**event,'sourceId':extra_id},W:{**wallet,'lastEventId':'quiz_'+extra_id}},
              expect='DENY'))
journey=B+'arenaJourney/progress'
advance={'next':2,'updatedAt':NOW}
journey_result={**result,'journeyStep':1}
journey_claim={**claim,'arena_step':1,'quiz_attempt':D}
ledger={E+'quiz_'+D:event,W:wallet}
submitted={S:start,A:answers}
x=case('first passed journey quiz completes its result and advances exactly once',R,
       data=journey_result,old=submitted,after={**ledger,journey:advance},claims=journey_claim);C.append(x)
C.append(mutate(x,'passed journey quiz must advance in the same transaction',
                lambda c:c.update(functionMocks=mocks(submitted,ledger))))
C.append(mutate(x,'signed journey result cannot omit the stage',
                lambda c:c['request']['resource']['data'].pop('journeyStep')))
C.append(mutate(x,'journey result cannot impersonate a future stage',
                lambda c:c['request']['auth']['token'].update(arena_step=2)))
x=case('journey advance requires a matching verified result',journey,data=advance,
       after={R:journey_result},claims=journey_claim);C.append(x)
C.append(mutate(x,'progress cannot skip a stage',lambda c:c['request']['resource']['data'].update(next=3)))
C.append(mutate(x,'progress cannot be advanced by a different member',lambda c:c['request']['auth'].update(uid='bob')))
C.append(mutate(x,'progress cannot advance without the simultaneous result',
                lambda c:c.update(functionMocks=mocks())))
C.append(mutate(x,'progress cannot advance after a failed result',
                lambda c:c.update(functionMocks=mocks(after={R:{**journey_result,'score':5}}))))
C.append(case('a lagging concurrent result cannot advance the already passed stage',journey,
              'update',{'next':3,'updatedAt':NOW},old={journey:advance},after={R:journey_result},
              claims=journey_claim,expect='DENY'))
C.append(case('final stage advances to completed',journey,'update',{'next':451,'updatedAt':NOW},
              old={journey:{'next':450}},after={R:{**journey_result,'journeyStep':450}},
              claims={**journey_claim,'arena_step':450}))
C.append(case('completion cannot advance any further',journey,'update',{'next':452,'updatedAt':NOW},
              old={journey:{'next':451}},after={R:{**journey_result,'journeyStep':451}},
              claims={**journey_claim,'arena_step':451},expect='DENY'))
for c in C:c['label']=c['label'].replace('Training:','Game:')
pathlib.Path('miniapp/tests/game-rules-cases.json').write_text(json.dumps(C,ensure_ascii=False,indent=2)+'\n');print(len(C),'game cases')
