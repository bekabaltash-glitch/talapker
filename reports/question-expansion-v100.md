# TALAPKER оқу базасы · v100

v97 нұсқасындағы 13 220 тапсырмаға алғашқы жинақтан 65, келесі жинақтан 320 тапсырма қосылды. Қазір 16 пәнде 13 605 белсенді тапсырма бар. Екінші жинақ әр пәнге 20 тапсырмадан береді. Оқу сауаттылығында алты жаңа мәтін бар. Олардың әрқайсысына 2, 3 немесе 5 сұрақтан берілген.

## Әдіс және дереккөздер

Алғашқы жинақтағы сұрақ нөмірлері [ҰТО үлгілеріне](https://testcenter.kz/?page_id=23376) сәйкес келеді. Екінші жинақта жаттығулардың шарттары мен жауаптары TALAPKER үшін жазылды. Жинақ ішіндегі нөмірлер тұрақты идентификаторға арналған. Есеп түрлері мен тақырыптарын таңдауда мына үлгілер қаралды.

- [ҰТО математика](https://testcenter.kz/upload/iblock/afa/Matematika-III-n_s_a.pdf), [физика](https://testcenter.kz/upload/iblock/477/Fizika-III-n_s_a.pdf), [биология](https://testcenter.kz/upload/iblock/575/Biologiya-III-n_s_a.pdf), [география](https://testcenter.kz/upload/iblock/785/Geografiya-III-n_s_a.pdf)
- [ҰТО дүниежүзі тарихы](https://testcenter.kz/upload/iblock/b1a/D_niezh_zi-tarikhy-III-n_s_a.pdf), [құқық негіздері](https://testcenter.kz/upload/iblock/296/_y_-negizderi-III-n_s_a.pdf)
- [Қазақ әдебиеті](https://testcenter.kz/upload/iblock/b36/Kazakhskaya-literatura-III-variant.pdf), [орыс әдебиеті](https://testcenter.kz/upload/iblock/19a/Russkaya-literatura-III-variant.pdf), [орыс тілі](https://testcenter.kz/upload/iblock/042/Orys-tili-I-n_s_a.pdf)
- [Qazstep пәндік үлгілері](https://qazstep.kz/ru/ent), [Әділет құқықтық ақпарат жүйесі](https://adilet.zan.kz/kaz/)

## Тексеріс

Қайта құрастыру үшін `python3 scripts/question_bank_v3/generate.py` командасын орындаңыз. Кілттер мен тапсырмаларды тексеруге `python3 -m unittest discover -s scripts/question_bank_v3 -p 'test_*.py'` және `python3 scripts/question_bank_v3/verify_answers.py` қолданылады. Қиындық деңгейлері редакциялық бағалауға сүйенеді. Пән мұғалімдерінің тәуелсіз сараптамасы және оқушылардың жауаптарына негізделген калибрлеу жүргізілген жоқ.
