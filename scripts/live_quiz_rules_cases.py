"""Firestore allow/deny fixtures for the live quiz room lifecycle."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path

PREFIX = '/databases/(default)/documents/'
CODE = 'ABCD2345'
ROOM = 'liveRooms/' + CODE
ROUND = ROOM + '/rounds/0'
PLAYER = ROOM + '/players/student'
ANSWER = ROUND + '/answers/student'
START = datetime(2026, 11, 23, 9, tzinfo=timezone.utc)

def stamp(seconds):
    return (START + timedelta(seconds=seconds)).isoformat().replace('+00:00', 'Z')

def room(phase, index, players=1):
    return dict(hostUid='host', phase=phase, index=index, players=players, createdAt=stamp(0))

cases = []
def add(label, path, method, *, uid='host', before=None, data=None,
        documents=None, after=None, claims=None, second=10, allow=True):
    request = dict(path=PREFIX + path, method=method, time=stamp(second))
    if uid:
        request['auth'] = dict(uid=uid, token={'telegram': True, **(claims or {})})
    if data is not None:
        request['resource'] = {'data': data}
    mocks = []
    for name, docs in [('get', documents), ('getAfter', after)]:
        for key, value in (docs or {}).items():
            mocks.append(dict(function=name, args=[{'exactValue': PREFIX + key}],
                              result={'value': {'data': value}}))
    for key in (documents or {}).keys():
        mocks.append(dict(function='exists', args=[{'exactValue': PREFIX + key}], result={'value': True}))
    mocks.append(dict(function='exists', args=[{'anyValue': {}}], result={'value': False}))
    case = dict(label='Live quiz: ' + label, expectation='ALLOW' if allow else 'DENY',
                request=request, functionMocks=mocks)
    if before is not None:
        case['resource'] = {'data': before}
    cases.append(case)

lobby = room('lobby', -1)
question = room('question', 0)
reveal = room('reveal', 0)
player = dict(name='Student', joinedAt=stamp(10))
opened = dict(text='2 + 2?', options=['4', '5', '6', '7'], seal='opaque', openedAt=stamp(10))
revealed = dict(**opened, correct='A', revealedAt=stamp(40))
opening_claim = dict(live_code=CODE, live_index=0, live_action='open', live_text=opened['text'],
                     live_options=opened['options'], live_seal='opaque')
reveal_claim = dict(live_code=CODE, live_index=0, live_action='reveal', live_correct='A', live_seal='opaque')
today = int((START.timestamp()+18000)//86400)
counter = 'members/host/liveRoomDays/' + str(today)
def host_claim(tier):
    return dict(plan_tier=tier,plan_until=int(START.timestamp()*1000)+7200000,
                plan_day=today,plan_limit=10 if tier=='pro' else 5)
for tier,capacity,maximum in [('free',5,1),('plus',15,3),('pro',30,8)]:
    auth=host_claim(tier) if tier!='free' else None
    new_room={**room('lobby',-1,0),'capacity':capacity}
    old={counter:{'used':maximum-1}} if maximum>1 else {}
    next_slot=dict(used=maximum,lastCode=CODE,updatedAt=stamp(0))
    add(tier+' room is paired with last available slot',ROOM,'create',data=new_room,
        documents=old,after={counter:next_slot},claims=auth,second=0)
    add(tier+' slot is paired with a room',counter,'update' if old else 'create',data=next_slot,
        before=old.get(counter),documents=old,after={ROOM:new_room},claims=auth,second=0)
    add(tier+' next room is denied after the daily cap',ROOM,'create',data=new_room,
        documents={counter:next_slot},after={counter:{**next_slot,'used':maximum+1}},
        claims=auth,second=0,allow=False)
    add(tier+' cap applies to any joining player',ROOM,'update',uid='student',
        before={**room('lobby',-1,capacity),'capacity':capacity},
        data={**room('lobby',-1,capacity+1),'capacity':capacity},after={PLAYER:player},allow=False)
add('room capacity cannot be inflated', ROOM, 'create', data={**room('lobby',-1,0),'capacity':30},
    after={counter:dict(used=1,lastCode=CODE,updatedAt=stamp(0))},second=0,allow=False)
add('room creation requires a current-day counter',ROOM,'create',
    data={**room('lobby',-1,0),'capacity':5},second=0,allow=False)
add('visitor cannot enumerate rooms', ROOM, 'list', uid='student', allow=False)
add('paired join increments room count', ROOM, 'update', uid='student', before=room('lobby', -1, 0),
    data=lobby, after={PLAYER: player})
add('join creates own display name', PLAYER, 'create', uid='student', data=player,
    documents={ROOM: room('lobby', -1, 0)}, after={ROOM: lobby})
add('lobby limit is enforced', ROOM, 'update', uid='student', before=room('lobby', -1, 30),
    data=room('lobby', -1, 31), after={PLAYER: player}, allow=False)
add('opening requires a paired question write', ROOM, 'update', before=lobby, data=question, after={ROUND: opened})
add('signed question can be opened', ROUND, 'create', data=opened, documents={ROOM: lobby},
    after={ROOM: question}, claims=opening_claim)
add('round contents must match server', ROUND, 'create', data={**opened, 'text': 'Changed'}, documents={ROOM: lobby},
    after={ROOM: question}, claims=opening_claim, allow=False)
add('outsider cannot read round', ROUND, 'get', uid='outsider', documents={ROOM: question}, allow=False)
add('member can read round', ROUND, 'get', uid='student', documents={ROOM: question, PLAYER: player})
add('host cannot read answers during active round', ANSWER, 'list', documents={ROOM: question, ROUND: opened}, allow=False)
add('on-time answers are allowed', ANSWER, 'create', uid='student', data=dict(choice='A', answeredAt=stamp(20)),
    documents={ROOM: question, ROUND: opened, PLAYER: player}, second=20)
add('answers are immutable', ANSWER, 'update', uid='student', data=dict(choice='B', answeredAt=stamp(20)),
    documents={ROOM: question, ROUND: opened, PLAYER: player}, second=20, allow=False)
add('answer deadline uses server time', ANSWER, 'create', uid='student', data=dict(choice='A', answeredAt=stamp(40)),
    documents={ROOM: question, ROUND: opened, PLAYER: player}, second=40, allow=False)
add('signed reveal is allowed at deadline', ROUND, 'update', before=opened, data=revealed,
    documents={ROOM: question}, after={ROOM: reveal}, claims=reveal_claim, second=40)
add('reveal must wait until deadline', ROUND, 'update', before=opened, data={**revealed, 'revealedAt': stamp(39)},
    documents={ROOM: question}, after={ROOM: reveal}, claims=reveal_claim, second=39, allow=False)
add('room advances together with reveal', ROOM, 'update', before=question, data=reveal, after={ROUND: revealed}, second=40)
add('participants can read answers after reveal', ANSWER, 'list', uid='student',
    documents={ROOM: reveal, PLAYER: player, ROUND: revealed}, second=40)
add('outsiders cannot read revealed answers', ANSWER, 'list', uid='outsider',
    documents={ROOM: reveal, ROUND: revealed}, second=40, allow=False)
add('room cannot accept writes after expiration', ROOM, 'update', before=lobby, data=question,
    after={ROUND: {**opened, 'openedAt': stamp(7200)}}, second=7200, allow=False)
add('last reveal can finish', ROOM, 'update', before=room('reveal', 9), data=room('finished', 9), second=450)

Path('miniapp/tests/live-quiz-rules-cases.json').write_text(json.dumps(cases, ensure_ascii=False, indent=2)+'\n')
print(f'{len(cases)} live quiz cases')
