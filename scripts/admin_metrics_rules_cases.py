"""Authorization and atomic update fixtures for TALAPKER analytics."""
import pathlib,json,copy,datetime
exec(pathlib.Path('scripts/growth_rules_cases.py').read_text().split('C=[];')[0])

ADMIN='tg_b8bb23e5933312e135d9748161988d02'
ACTOR='tg_'+'a'*32
OTHER='tg_'+'c'*32
DAY_KEY=str(DAY)
JOURNAL=f'analyticsUsers/{ACTOR}/days/{DAY_KEY}'
EVENT=JOURNAL+'/events/visit'
ROLLUP=f'analyticsDaily/{DAY_KEY}_a'
MEMBER='members/'+ACTOR
visit={'key':'visit_0_o','value':0,'source':'','bucket':'a','createdAt':NOW}
log={'total':1,'lastEvent':'visit','updatedAt':NOW}
total={'day':DAY,'bucket':'a','lastEvent':'visit','updatedAt':NOW,'counts':{'visit_0_o':1},'values':{'visit_0_o':0}}
proof={MEMBER:{'invitedBy':'','createdAt':NOW}}
attached={EVENT:visit,JOURNAL:log,ROLLUP:total}
def metrics(label,path,method='create',data=None,old=None,after=None,expect='ALLOW',uid=ACTOR):
 c=case(label,path,method,data,old,after,expect,uid)
 c['label']='Metrics: '+label
 return c
C=[
 metrics('owner writes one visit with quota and aggregate',EVENT,data=visit,old=proof,after=attached),
 metrics('owner creates the quota for its paired visit',JOURNAL,data=log,old=proof,after=attached),
 metrics('owner increments their bucket with an immutable event',ROLLUP,data=total,old=proof,after=attached),
 metrics('admin can read aggregates',ROLLUP,'get',uid=ADMIN),
 metrics('admin can list aggregates',ROLLUP,'list',uid=ADMIN),
 metrics('student cannot read analytics aggregates',ROLLUP,'get',expect='DENY'),
 metrics('student cannot list analytics aggregates',ROLLUP,'list',expect='DENY'),
 metrics('another user cannot read an event',EVENT,'get',uid=OTHER,expect='DENY'),
 metrics('admin report role cannot read the user event',EVENT,'get',uid=ADMIN,expect='DENY'),
 metrics('owner can read a journal day',JOURNAL,'get'),
 metrics('no event without its quota and aggregate',EVENT,data=visit,old=proof,expect='DENY'),
 metrics('a client cannot reuse another account events',EVENT,data=visit,old=proof,after=attached,uid=OTHER,expect='DENY'),
 metrics('a client cannot forge referral attribution',EVENT,data={**visit,'key':'visit_0_r'},old=proof,after=attached,expect='DENY'),
 metrics('client cannot increment a rollup without event',ROLLUP,data=total,old=proof,expect='DENY'),
 metrics('client cannot write a different rollup bucket',f'analyticsDaily/{DAY_KEY}_c',data={**total,'bucket':'c'},old=proof,after=attached,expect='DENY'),
 metrics('client cannot increase count beyond one',ROLLUP,data={**total,'counts':{'visit_0_o':2}},old=proof,after=attached,expect='DENY'),
 metrics('client cannot insert unrelated counters',ROLLUP,data={**total,'counts':{'visit_0_o':1,'quiz_finish':1}},old=proof,after=attached,expect='DENY'),
 metrics('client cannot overwrite issued event',EVENT,'update',visit,old={**proof,EVENT:visit},after=attached,expect='DENY'),
 metrics('client cannot replay prior event against the bucket',ROLLUP,'update',{**total,'counts':{'visit_0_o':2}},old={**proof,EVENT:visit,ROLLUP:total},after=attached,expect='DENY'),
 metrics('daily journal is bounded at 120 events',JOURNAL,'update',{**log,'total':121},old={**proof,JOURNAL:{**log,'total':120}},after=attached,expect='DENY'),
]
prize_id='coins_quiz_'+DAY_KEY
prize_event=JOURNAL+'/events/'+prize_id
quiz={'key':'coins_quiz','value':5,'source':DAY_KEY,'bucket':'a','createdAt':NOW}
quiz_proof={MEMBER+'/coinEvents/quiz_'+DAY_KEY:{'delta':5,'createdAt':NOW}}
quiz_pair={JOURNAL:{**log,'lastEvent':prize_id},ROLLUP:{**total,'lastEvent':prize_id},prize_event:quiz}
C.append(metrics('recording issuance requires the actual coin ledger',prize_event,data=quiz,old=quiz_proof,after=quiz_pair))
C.append(metrics('client cannot claim fictitious token issuance',prize_event,data=quiz,after=quiz_pair,expect='DENY'))
pathlib.Path('miniapp/tests/admin-metrics-rules-cases.json').write_text(json.dumps(C,ensure_ascii=False,indent=2)+'\n')
print(len(C),'analytics rule cases')
