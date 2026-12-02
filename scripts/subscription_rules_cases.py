"""Daily plan limits are atomic, account-bound and enforced by signed claims."""
import pathlib,json,datetime,copy
exec(pathlib.Path('scripts/growth_rules_cases.py').read_text().split('C=[];')[0])
C=[];day=str(DAY);session='subscription-session-0001';credit='sub_'+day+'_1';base='members/alice/';counter=base+'subscriptionDays/'+day;redemption=base+'redemptions/'+credit;start=base+'testStarts/'+session
claims={'plan_until':int(datetime.datetime.fromisoformat('2026-12-17T10:00:00+00:00').timestamp()*1000),'plan_day':DAY}
r={'sessionId':session,'createdAt':NOW};s={'creditId':credit,'createdAt':NOW};c={'used':1,'lastSessionId':session,'updatedAt':NOW};member={'invitedBy':'','createdAt':NOW};old={'members/alice':member};after={counter:c,start:s,redemption:r}
x=case('subscription slot requires attested term and paired counter',redemption,data=r,old=old,after=after,claims=claims);C.append(x)
C.append(mutate(x,'cached or fabricated plan without signature denied',lambda c:c['request']['auth'].update(token={'telegram':True})))
C.append(mutate(x,'expired plan cannot start another test',lambda c:c['request']['auth']['token'].update(plan_until=1)))
C.append(mutate(x,'yesterday claim cannot be reused',lambda c:c['request']['auth']['token'].update(plan_day=DAY-1)))
C.append(mutate(x,'cannot reserve another account slot',lambda c:c['request']['auth'].update(uid='bob')))
C.append(mutate(x,'cannot claim quota without session pointer',lambda c:c.update(functionMocks=mocks(old,{counter:after[counter]}))))
C.append(mutate(x,'cannot reuse an existing session pointer',lambda c:c.update(functionMocks=mocks({**old,start:s},after))))
x=case('first daily counter writes with paired start and redemption',counter,data=c,old=old,after=after,claims=claims);C.append(x)
C.append(mutate(x,'counter cannot jump straight to ten',lambda c:c['request']['resource']['data'].update(used=10)))
C.append(mutate(x,'counter cannot decrement or reset',lambda c:c.update(functionMocks=mocks({**old,counter:{**after[counter],'used':9}},after))))
C.append(mutate(x,'counter cannot be deleted',lambda c:c['request'].update(method='delete')))
C.append(mutate(x,'counter cannot update without redemption',lambda c:c.update(functionMocks=mocks(old,{start:s}))))
C.append(mutate(x,'counter cannot attach someone else session',lambda c:c['request']['resource']['data'].update(lastSessionId='another-session-00001')))
C.append(mutate(x,'counter only stores known fields',lambda c:c['request']['resource']['data'].update(limit=999)))
C.append(case('new day starts at one regardless yesterday usage',counter,data=c,old={**old,base+'subscriptionDays/'+str(DAY-1):{**c,'used':10}},after=after,claims=claims))
C.append(case('future day cannot be reserved',base+'subscriptionDays/'+str(DAY+1),data=c,old=old,after=after,claims=claims,expect='DENY'))
C.append(case('own daily usage can be read',counter,'get',old={counter:c}))
C.append(case('other users daily usage is private',counter,'get',old={counter:c},uid='bob',expect='DENY'))
C.append(case('subscription start can be read after expiry',start,'get',old={start:s}))
C.append(case('subscription start cannot be rewritten for another slot',start,'update',{**s,'creditId':'sub_'+day+'_2'},old={start:s},expect='DENY',claims=claims))
plus={**claims,'plan_limit':5,'plan_tier':'plus'}
pro={**claims,'plan_limit':10,'plan_tier':'pro'}
legacy_plus={**claims,'plan_limit':10}
legacy_pro={**claims,'plan_limit':20}
for plan,attestation,slots,limit in [
 ('Plus',plus,[5,6],5),('Pro',pro,[6,10,11],10),
 ('legacy Plus',legacy_plus,[5,6],5),('legacy Pro',legacy_pro,[5,6],5)
]:
 for slot in slots:
  slot_credit='sub_'+day+'_'+str(slot)
  slot_path=base+'redemptions/'+slot_credit
  expected='ALLOW' if slot<=limit else 'DENY'
  slot_counter={**c,'used':slot}
  slot_start={**s,'creditId':slot_credit}
  slot_old={**old,counter:{**c,'used':slot-1}}
  C.append(case(plan+' counter at '+str(slot),counter,'update',slot_counter,old=slot_old,
      after={start:slot_start,slot_path:r},claims=attestation,expect=expected))
  C.append(case(plan+' redemption at '+str(slot),slot_path,data=r,old=slot_old,
      after={counter:slot_counter,start:slot_start},claims=attestation,expect=expected))
t=case('invalid signed limit is refused',counter,data=c,old=old,after=after,claims={**claims,'plan_limit':99},expect='DENY')
C.append(t)
payment_cases=json.loads(pathlib.Path('miniapp/tests/rules-cases.json').read_text())
new_pro=copy.deepcopy(next(x for x in payment_cases if x['label']=='Payment: valid quoted package can be requested'))
new_pro['label']='Payment: Pro is quoted at the listed amount'
new_pro['request']['resource']['data'].update(packageId='pro30',quantity=0,amountKzt=4900)
C.append(new_pro)
C.append(mutate(new_pro,'cannot quote Pro at the Plus price',lambda x:x['request']['resource']['data'].update(amountKzt=3000)))
for count,amount in [(1,50),(5,200),(10,350),(20,600)]:
 ticket_quote=copy.deepcopy(new_pro)
 ticket_quote['label']=f'Payment: {count} duel tickets are quoted at {amount}'
 ticket_quote['request']['resource']['data'].update(packageId=f'duel{count}',quantity=0,amountKzt=amount)
 C.append(ticket_quote)
C.append(mutate(ticket_quote,'cannot quote twenty duel tickets for the price of one',
                lambda x:x['request']['resource']['data'].update(amountKzt=50)))
C.append(mutate(ticket_quote,'cannot quote a duel pack as full-test credits',
                lambda x:x['request']['resource']['data'].update(quantity=20)))
ticket_purchase=copy.deepcopy(next(x for x in payment_cases if x['label']=='Payment: matching approved purchase is permitted for owner batch'))
ticket_purchase['label']='Payment: approved purchase records the correct duel package'
ticket_purchase['request']['resource']['data'].update(packageId='duel5',quantity=0,amountKzt=200)
for mock in ticket_purchase['functionMocks']:
 mock['result']['value']['data'].update(packageId='duel5',quantity=0,amountKzt=200)
C.append(ticket_purchase)
C.append(mutate(ticket_purchase,'cannot attach a larger package to the approved purchase',
                lambda x:x['request']['resource']['data'].update(packageId='duel20')))
ticket_approval=copy.deepcopy(next(x for x in payment_cases if x['label']=='Payment: owner can approve only with matching atomic ledger and purchase'))
ticket_approval['label']='Payment: duel ticket approval pairs the bank transfer and correct purchase'
for original in [ticket_approval['request']['resource'],ticket_approval['resource']]:
 original['data'].update(packageId='duel5',quantity=0,amountKzt=200)
for mock in ticket_approval['functionMocks']:
 if mock['function']=='getAfter':
  mock['result']['value']['data'].update(quantity=0,amountKzt=200)
  if '/purchases/' in mock['args'][0]['exactValue']:
   mock['result']['value']['data']['packageId']='duel5'
C.append(ticket_approval)
inviter='tg_'+'a'*32
friends=['tg_'+format(i,'032x') for i in range(10)]
bonus_path='members/'+inviter+'/subscriptionBonuses/referralPlus'
bonus_data={'friendUids':friends,'createdAt':NOW}
proof={'members/'+inviter+'/rewards/'+friend:{'friendUid':friend,'coinOnly':True,'createdAt':NOW} for friend in friends}
eligible_bonus=case('ten verified friends grant one Plus bonus',bonus_path,data=bonus_data,old=proof,uid=inviter)
C.append(eligible_bonus)
C.append(mutate(eligible_bonus,'nine referrals cannot qualify',
                lambda x:x.update(functionMocks=mocks(dict(list(proof.items())[:9])))))
C.append(mutate(eligible_bonus,'a duplicate friend cannot be counted as ten',
                lambda x:x['request']['resource']['data'].update(friendUids=friends[:9]+[friends[0]])))
C.append(mutate(eligible_bonus,'another inviter cannot claim the same grant',
                lambda x:x['request']['auth'].update(uid=friends[0])))
C.append(mutate(eligible_bonus,'bonus start time cannot be chosen by the client',
                lambda x:x['request']['resource']['data'].update(createdAt='2026-12-17T10:00:00Z')))
C.append(mutate(eligible_bonus,'extra bonus ID cannot grant another month',
                lambda x:x['request'].update(path=P+bonus_path+'2')))
C.append(case('claimed bonus cannot be renewed by overwriting',bonus_path,'update',bonus_data,
              old={**proof,bonus_path:bonus_data},uid=inviter,expect='DENY'))
C.append(case('owner can fetch their bonus status',bonus_path,'get',uid=inviter))
C.append(case('another user cannot read private bonus proof',bonus_path,'get',
              old={bonus_path:bonus_data},uid=friends[0],expect='DENY'))
for c in C:c['label']=c['label'].replace('Training:','Daily subscription:')
pathlib.Path('miniapp/tests/subscription-rules-cases.json').write_text(json.dumps(C,ensure_ascii=False,indent=2)+'\n');print(len(C),'subscription rule cases')
