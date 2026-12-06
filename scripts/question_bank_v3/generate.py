"""Rebuild ONLY the maintained Mini App bank; legacy Flutter drafts stay archived."""
from core import *
from quantitative import emit_problem,multi_numeric,match_numeric,context_numeric,context_info
from reasoning import CASES,combined_case,context_reasoning
from history import history_single,history_multi,history_matching,context_history,kazakh_facts
from reading import generate_reading,add_editorial_reading
from editorial import add_editorial_questions
from quality import fix_numeric_choices
from specification import load_specification_drills,write_specification

NUMERIC=['mathematics','informatics','physics','chemistry','biology','geography']
TEXTUAL=['foreignLanguage','law','kazakhLanguage','russianLanguage','kazakhLiterature','russianLiterature']

def run():
 BANKS.clear()
 PROOFS.clear()
 for subject in NUMERIC+TEXTUAL+['worldHistory']:
  # Enough raw variants for at least 500 distinct content fingerprints AFTER deduplication.
  cycles=48 if subject in ['mathematics','informatics'] else 40
  for cycle in range(cycles):
   for level,count in [('easy',4),('medium',9),('hard',12)]:
    for j in range(count):
     k=cycle*31+j
     if subject in NUMERIC:emit_problem(subject,level,k)
     elif subject in TEXTUAL:combined_case(subject,level,k)
     else:history_single(subject,level,k)
   if subject=='informatics':context_info(cycle)
   elif subject in NUMERIC:context_numeric(subject,cycle)
   elif subject in TEXTUAL:context_reasoning(subject,cycle)
   else:context_history(subject,cycle)
   for kind,distribution in [('multipleChoice',[('medium',2),('hard',3)]),('matching',[('medium',3),('hard',2)])]:
    for level,count in distribution:
     for j in range(count):
      k=cycle*11+j
      if subject in NUMERIC:(multi_numeric if kind=='multipleChoice' else match_numeric)(subject,level,k)
      elif subject in TEXTUAL:combined_case(subject,level,k,kind)
      else:(history_multi if kind=='multipleChoice' else history_matching)(subject,level,k)
 for subject in ['history','mathLiteracy']:
  for level,count in [('easy',100),('medium',550),('hard',1200)]:
   for k in range(count):
    if subject=='history':history_single(subject,level,k)
    else:emit_problem(subject,level,k)
 generate_reading(75)
 add_editorial_questions()
 add_editorial_reading()
 specification=load_specification_drills()
 for questions in BANKS.values():
  for question in questions:
   fix_numeric_choices(question)
 write_all()
 write_specification(specification)

if __name__=='__main__':run()
