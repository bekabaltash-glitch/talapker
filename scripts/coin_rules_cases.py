"""Focused allow/deny fixtures for the coin ledger's atomic write contracts."""
import copy,datetime,json,pathlib
P='/databases/(default)/documents/'
NOW='2026-11-16T16:00:00Z'; ADMIN='tg_b8bb23e5933312e135d9748161988d02'; U='alice'; O='11111111-1111-4111-8111-111111111111'
W='members/alice/coins/wallet'; E='members/alice/coinEvents/'; X='coinExchanges/'+O; PR='coinPrizes/book'; DAY=int((datetime.datetime.fromisoformat(NOW.replace('Z','+00:00')).timestamp()+18000)//86400)
def mocks(old=None,after=None):
 old=old or {};after=after or {};out=[]
 for path,data in old.items():
  out.append({'function':'exists','args':[{'exactValue':P+path}],'result':{'value':True}})
  out.append({'function':'get','args':[{'exactValue':P+path}],'result':{'value':{'data':data}}})
 out.append({'function':'exists','args':[{'anyValue':{}}],'result':{'value':False}})
 for path,data in after.items():out.append({'function':'getAfter','args':[{'exactValue':P+path}],'result':{'value':{'data':data}}})
 return out
def case(label,path,method='create',data=None,old=None,after=None,expect='ALLOW',uid=U,claims=None):
 request={'path':P+path,'method':method,'time':NOW,'auth':{'uid':uid,'token':{'telegram':True,**(claims or {})}}}
 if data is not None:request['resource']={'data':data}
 c={'label':'Coins: '+label,'expectation':expect,'request':request,'functionMocks':mocks(old,after)}
 if old and path in old:c['resource']={'data':old[path]}
 return c
def mutate(c,label,change,expect='DENY'):
 c=copy.deepcopy(c);c['label']='Coins: '+label;c['expectation']=expect;change(c);return c
wallet={'balance':20,'earned':20,'spent':0,'lastEventId':'ref_bob','updatedAt':NOW}
event={'kind':'referral','delta':20,'sourceId':'bob','createdAt':NOW}
zero={'balance':0,'earned':0,'spent':0,'lastEventId':'old','updatedAt':NOW}
cases=[]
c=case('first wallet requires paired event',W,data=wallet,after={E+'ref_bob':event});cases.append(c)
cases.append(mutate(c,'balance cannot be forged',lambda c:c['request']['resource']['data'].update(balance=200)))
cases.append(mutate(c,'wallet without event denied',lambda c:c.update(functionMocks=mocks())))
cases.append(mutate(c,'another account cannot update wallet',lambda c:c['request']['auth'].update(uid='bob')))
cases.append(mutate(c,'wallet cannot be deleted',lambda c:c['request'].update(method='delete')))
c=case('registered referral mints exactly 20',E+'ref_bob',data=event,old={W:zero,'members/alice/rewards/bob':{'friendUid':'bob','coinOnly':True}},after={W:wallet});cases.append(c)
cases.append(mutate(c,'referral amount cannot be forged',lambda c:c['request']['resource']['data'].update(delta=200)))
cases.append(mutate(c,'referral requires registration proof',lambda c:c.update(functionMocks=mocks({W:zero},{W:wallet}))))
cases.append(mutate(c,'referral event cannot be replay updated',lambda c:c['request'].update(method='update')))
claims={'coin_event_id':'exam_'+str(DAY),'coin_amount':30,'coin_session':'exam-session-123456','coin_day':DAY};src='members/alice/coinExamStarts/exam-session-123456';claim='members/alice/coinExamClaims/exam-session-123456';exam={'kind':'exam','delta':30,'sourceId':'exam-session-123456','createdAt':NOW};ew={**wallet,'balance':30,'earned':30,'lastEventId':claims['coin_event_id']}
c=case('legacy exam token cannot mint points',E+claims['coin_event_id'],data=exam,old={W:zero,src:{'questionIds':[]}},after={W:ew,claim:{'eventId':claims['coin_event_id'],'coins':30,'createdAt':NOW}},claims=claims,expect='DENY');cases.append(c)
cases.append(mutate(c,'client score without attestation denied',lambda c:c['request']['auth'].update(token={'telegram':True})))
cases.append(mutate(c,'attestation expires at day boundary',lambda c:c['request']['auth']['token'].update(coin_day=DAY-1)))
cases.append(mutate(c,'one attempt cannot earn on another day',lambda c:c.update(functionMocks=mocks({W:zero,src:{},claim:{'eventId':'old-day'}},{W:ew,claim:{'eventId':claims['coin_event_id']}}))))
prize={'title':'Кітап','description':'Оқу кітабы','emoji':'📖','cost':50,'stock':1,'active':True,'lastOrderId':'','updatedAt':NOW}
c=case('owner can add prize',PR,data=prize,uid=ADMIN);cases.append(c)
cases.append(mutate(c,'student cannot add prize',lambda c:c['request']['auth'].update(uid=U)))
cases.append(mutate(c,'negative prize cost denied',lambda c:c['request']['resource']['data'].update(cost=-1)))
cases.append(mutate(c,'negative stock denied',lambda c:c['request']['resource']['data'].update(stock=-1)))
revision='33333333-3333-4333-8333-333333333333'
managed={**prize,'productUrl':'https://kaspi.kz/shop/p/book-123/','imageUrl':'https://example.com/book.jpg','productRevision':revision}
c=case('admin can publish a numbered product slot','coinPrizes/slot-1',data=managed,uid=ADMIN);cases.append(c)
cases.append(mutate(c,'non-HTTPS product media denied',lambda c:c['request']['resource']['data'].update(imageUrl='http://example.com/book.jpg')))
spent={'kind':'spend','delta':-50,'sourceId':O,'createdAt':NOW};sw={'balance':50,'earned':100,'spent':50,'lastEventId':'spend_'+O,'updatedAt':NOW};order={'uid':U,'prizeId':'book','title':'Кітап','cost':50,'kind':'physical','status':'requested','createdAt':NOW};newprize={**prize,'stock':0,'lastOrderId':O}
purchase_id='TP-ABCDEFGH';purchase_path='members/alice/purchases/'+purchase_id
receipt={'paymentCode':purchase_id,'quantity':0,'amountKzt':3000,'createdAt':'2025-10-30T10:00:00Z'}
member_path='members/alice';active_path=member_path+'/growth/progress'
cutoff=datetime.datetime.fromisoformat(NOW.replace('Z','+00:00'))-datetime.timedelta(days=60)
eligible={member_path:{'createdAt':cutoff.isoformat().replace('+00:00','Z')},active_path:{'days':60}}
old_prize={PR:prize,purchase_path:receipt,**eligible};after_prize={E+'spend_'+O:spent,W:sw,PR:newprize}
delivery={'recipient':'Test Recipient','phone':'+77000000000','locality':'Almaty','address':'Test street 1','postalCode':'050000'}
order={**order,'subscriptionPurchaseId':purchase_id,'delivery':delivery}
c=case('physical exchange pairs stock and debit with old paid subscription',X,data=order,old=old_prize,after=after_prize);cases.append(c)
cases.append(case('physical exchange accepts an alphanumeric postal code',X,data={**order,'delivery':{**delivery,'postalCode':'Z11C9H6'}},old=old_prize,after=after_prize))
cases.append(mutate(c,'physical checkout requires an address',lambda c:c['request']['resource']['data'].pop('delivery')))
cases.append(mutate(c,'physical checkout requires a postal code',lambda c:c['request']['resource']['data']['delivery'].update(postalCode='')))
cases.append(mutate(c,'malformed postal code denied',lambda c:c['request']['resource']['data']['delivery'].update(postalCode='ABC1234')))
cases.append(mutate(c,'invalid delivery phone denied',lambda c:c['request']['resource']['data']['delivery'].update(phone='invalid')))
cases.append(case('owner can read order delivery',X,'get',old={X:order}))
cases.append(case('administrator can read order delivery',X,'get',old={X:order},uid=ADMIN))
cases.append(case('another student cannot read order delivery',X,'get',old={X:order},uid='bob',expect='DENY'))
cases.append(mutate(c,'exchange without spend denied',lambda c:c.update(functionMocks=mocks(old_prize,{W:sw,PR:newprize}))))
cases.append(mutate(c,'exchange cannot change quoted cost',lambda c:c['request']['resource']['data'].update(cost=1)))
cases.append(mutate(c,'out of stock prize denied',lambda c:c.update(functionMocks=mocks({**old_prize,PR:{**prize,'stock':0}},after_prize))))
cases.append(mutate(c,'non-purchaser cannot redeem a physical prize',lambda c:c.update(functionMocks=mocks({PR:prize,**eligible},after_prize))))
cases.append(mutate(c,'another account purchase cannot qualify',lambda c:c.update(functionMocks=mocks({PR:prize,**eligible,'members/bob/purchases/'+purchase_id:receipt},after_prize))))
cases.append(mutate(c,'purchased tests do not qualify as a subscription',lambda c:c.update(functionMocks=mocks({**old_prize,purchase_path:{**receipt,'quantity':5,'amountKzt':800}},after_prize))))
cases.append(mutate(c,'purchased duel tickets do not qualify as a subscription',lambda c:c.update(functionMocks=mocks({**old_prize,purchase_path:{**receipt,'packageId':'duel5','amountKzt':200}},after_prize))))
cases.append(mutate(c,'59 verified daily tasks cannot claim a prize',
                    lambda c:c.update(functionMocks=mocks({**old_prize,active_path:{'days':59}},after_prize))))
recent=(cutoff+datetime.timedelta(seconds=1)).isoformat().replace('+00:00','Z')
cases.append(mutate(c,'prize cannot be claimed even a second before sixty elapsed days',
                    lambda c:c.update(functionMocks=mocks({**old_prize,member_path:{'createdAt':recent}},after_prize))))
cases.append(mutate(c,'pending progress cannot be counted in the same order',
                    lambda c:c.update(functionMocks=mocks({**old_prize,active_path:{'days':59}},{**after_prize,active_path:{'days':60}}))))
cases.append(mutate(c,'account without verified daily history cannot claim a prize',
                    lambda c:c.update(functionMocks=mocks({p:v for p,v in old_prize.items() if p!=active_path},after_prize))))
stock_path='coinPrizes/slot-1'
managed_order={**order,'prizeId':'slot-1','productRevision':revision}
c=case('paid Pro can redeem the current product in a slot',X,data=managed_order,
       old={stock_path:managed,purchase_path:{**receipt,'amountKzt':4900},**eligible},
       after={E+'spend_'+O:spent,W:sw,stock_path:{**managed,'stock':0,'lastOrderId':O}});cases.append(c)
cases.append(mutate(c,'stale slot revision denied',lambda c:c['request']['resource']['data'].update(productRevision=O)))
cases.append(mutate(c,'slot order cannot omit the product revision',lambda c:c['request']['resource']['data'].pop('productRevision')))
cases.append(case('a signed-in user can check if a new order ID is unused',X,'get'))
cases.append(case('another account cannot read a placed order',X,'get',old={X:order},expect='DENY',uid='bob'))
c=case('stock decrement requires paired exchange',PR,'update',newprize,old={PR:prize},after={X:order});cases.append(c)
cases.append(mutate(c,'stock cannot decrement without exchange',lambda c:c.update(functionMocks=mocks({PR:prize}))))
cases.append(mutate(c,'customer cannot edit prize cost',lambda c:c['request']['resource']['data'].update(cost=1)))
c=case('physical fulfillment is owner only',X,'update',{**order,'status':'fulfilled','note':'Берілді','resolvedAt':NOW,'resolvedBy':ADMIN},old={X:order},uid=ADMIN);cases.append(c)
cases.append(mutate(c,'student cannot fulfill own request',lambda c:c['request']['auth'].update(uid=U)))
refund={'kind':'refund','delta':50,'sourceId':O,'createdAt':NOW};rw={'balance':100,'earned':100,'spent':0,'lastEventId':'refund_'+O,'updatedAt':NOW};rejected={**order,'status':'rejected','note':'Қолда жоқ','resolvedAt':NOW,'resolvedBy':ADMIN}
c=case('rejection must return exact frozen cost',X,'update',rejected,old={X:order},after={E+'refund_'+O:refund},uid=ADMIN);cases.append(c)
cases.append(mutate(c,'rejection without refund denied',lambda c:c.update(functionMocks=mocks({X:order}))))
c=case('owner can refund recipient exactly once',E+'refund_'+O,data=refund,old={W:sw,X:order},after={W:rw,X:rejected},uid=ADMIN);cases.append(c)
cases.append(mutate(c,'recipient cannot self refund',lambda c:c['request']['auth'].update(uid=U)))
cases.append(mutate(c,'refund cannot be doubled',lambda c:c['request']['resource']['data'].update(delta=100)))
cases.append(case('private wallet cannot be read by another student',W,'get',expect='DENY',uid='bob'))
cases.append(case('owner can read own wallet',W,'get'))
credit='coin_'+O
redemption={'sessionId':'coin-credit-session-123','createdAt':NOW}
c=case('funded coin exchange grants one test entitlement','members/alice/redemptions/'+credit,data=redemption,old={'members/alice':{},X:{'uid':U,'kind':'test','status':'fulfilled'}});cases.append(c)
cases.append(mutate(c,'another users coin exchange cannot grant credit',lambda c:c.update(functionMocks=mocks({'members/alice':{},X:{'uid':'bob','kind':'test','status':'fulfilled'}}))))
cases.append(case('coin-only friend cannot also grant full test','members/alice/redemptions/bob',data=redemption,old={'members/alice':{},'members/alice/rewards/bob':{'coinOnly':True}},expect='DENY'))
cases.append(case('legacy friend test entitlement stays valid','members/alice/redemptions/bob',data=redemption,old={'members/alice':{},'members/alice/rewards/bob':{'friendUid':'bob'}}))
p=pathlib.Path('miniapp/tests/coin-rules-cases.json');p.write_text(json.dumps(cases,ensure_ascii=False,indent=2)+'\n');print(len(cases),'coin rule scenarios')
