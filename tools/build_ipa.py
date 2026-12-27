"""Rebuild US broad IPA from the pinned CMUdict source passed as argv[1]."""
from pathlib import Path
import hashlib,json,re,subprocess,sys

root=Path(__file__).resolve().parents[1]
raw=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(raw).hexdigest()=="81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22"
catalog=json.loads(subprocess.check_output(["node","-e","""
global.window=global; global.MALSSI_COURSES=[];
for(const name of ['words','word-deck','core-en','graded-en','graded-ref-en'])require('./site/'+name);
console.log(JSON.stringify([MALSSI_WORDS.filter(e=>e.lang==='en').map(e=>e.term),
 [...StudyVocabEN,...StudyRefEN].flat().map(e=>e[0])]));
"""],cwd=root))
phones=dict(zip("AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH".split(),
 "ɑ æ ʌ ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ i dʒ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z ʒ".split(),strict=True))
dictionary={}
for line in raw.decode().splitlines():
    key,*seq=line.split('#')[0].split()
    dictionary.setdefault(key,seq)
# Proper names and acronyms in CMUdict include clusters outside English onsets.
onsets={(c,) for c in "B CH D DH F G HH JH K L M N P R S SH T TH V W Y Z ZH".split()}
onsets.update(tuple(c.split()) for c in (
    "B L|B R|D R|F L|F R|G L|G R|K L|K R|K W|P L|P R|S K|S L|S M|S N|S P|S T|S W|"
    "SH R|T R|T W|TH R|S K R|S K W|S P R|S P L|S T R|M Y|K Y|P Y|B Y|F Y|V Y|HH Y"
).split("|"))

def transcribe(seq):
    vowels=[i for i,x in enumerate(seq) if x[-1].isdigit()]
    result=[{"AH0":"ə","ER0":"ɚ"}.get(x,phones[x.rstrip("012")]) for x in seq]
    for n,i in enumerate(vowels):
        if len(vowels)==1 or seq[i][-1]=="0":continue
        start=vowels[n-1]+1 if n else 0
        while start<i and tuple(seq[start:i]) not in onsets:start+=1
        result[start]=("ˈ" if seq[i][-1]=="1" else "ˌ")+result[start]
    return "".join(result)

# Editorial pronunciations for uncovered words and the senses in the lessons.
manual=dict(line.split() for line in """
generalizable ˈdʒɛnəɹəˌlaɪzəbəl
reproducible ˌɹipɹəˈdusəbəl
baseball ˈbeɪsˌbɔl
dj ˈdiˌdʒeɪ
dna ˌdiɛnˈeɪ
duration dʊˈɹeɪʃən
easygoing ˌiziˈɡoʊɪŋ
engineer ˌɛndʒəˈnɪɹ
engineering ˌɛndʒəˈnɪɹɪŋ
faraway ˈfɑɹəˌweɪ
fourteen ˌfɔɹˈtin
goodwill ˌɡʊdˈwɪl
gutsy ˈɡʌtsi
hospitable hɑˈspɪtəbəl
lemonade ˌlɛməˈneɪd
mankind mænˈkaɪnd
navigation ˌnævəˈɡeɪʃən
nearby ˌnɪɹˈbaɪ
nineteen ˌnaɪnˈtin
outside ˌaʊtˈsaɪd
overdue ˌoʊvɚˈdu
overhear ˌoʊvɚˈhɪɹ
overseer ˈoʊvɚˌsiɚ
pc ˌpiˈsi
realization ˌɹiələˈzeɪʃən
seventeen ˌsɛvənˈtin
sightseeing ˈsaɪtˌsiɪŋ
somewhat ˈsʌmwʌt
straightforward ˌstɹeɪtˈfɔɹwɚd
thereby ˌðɛɹˈbaɪ
thirteen ˌθɝˈtin
trainee tɹeɪˈni
tv ˌtiˈvi
underestimate ˌʌndɚˈɛstəˌmeɪt
well-known ˌwɛlˈnoʊn
widespread ˈwaɪdˌspɹɛd
worthwhile ˌwɝθˈwaɪl
live lɪv
use juz
close kloʊz
wind wɪnd
lead lid
perfect ˈpɝfɪkt
wound wund
row ɹoʊ
subject ˈsʌbdʒɛkt
increase ɪnˈkɹis
decrease dɪˈkɹis
tear tɪɹ
desert dɪˈzɝt
suspect ˈsʌspɛkt
content kənˈtɛnt
object əbˈdʒɛkt
frequent ˈfɹikwənt
permit pɚˈmɪt
separate ˈsɛpəˌɹeɪt
minute ˈmɪnɪt
import ɪmˈpɔɹt
export ˈɛkspɔɹt
alternate ˈɔltɚˌneɪt
contract ˈkɑntɹækt
refuse ɹɪˈfjuz
ear ɪɹ
hear hɪɹ
of əv
borrow ˈbɑɹoʊ
anomaly əˈnɑməli
read ɹid
transfer tɹænsˈfɝ
refund ˈɹiˌfʌnd
conduct kənˈdʌkt
estimate ˈɛstəˌmeɪt
attribute əˈtɹɪbjut
progress ˈpɹɑɡɹɛs
replicate ˈɹɛpləˌkeɪt
antonym ˈæntəˌnɪm
archeologist ˌɑɹkiˈɑlədʒɪst
armful ˈɑɹmfʊl
bathhouse ˈbæθˌhaʊs
chaotically keɪˈɑtɪkli
contextualize kənˈtɛkstʃuəˌlaɪz
counterargument ˈkaʊntɚˌɑɹɡjəmənt
counterexample ˈkaʊntɚɪɡˌzæmpəl
counterfactual ˌkaʊntɚˈfæktʃuəl
damply ˈdæmpli
declination ˌdɛkləˈneɪʃən
delimit dɪˈlɪmɪt
denotation ˌdinoʊˈteɪʃən
determiner dɪˈtɝmənɚ
detestable dɪˈtɛstəbəl
disaggregate dɪsˈæɡɹəˌɡeɪt
earache ˈɪɹˌeɪk
examinee ɪɡˌzæməˈni
externality ˌɛkstɚˈnæləti
falsifiable ˈfɔlsəˌfaɪəbəl
forlornly fɚˈlɔɹnli
gaiety ˈɡeɪəti
generalizability ˌdʒɛnəɹəlaɪzəˈbɪləti
gracefulness ˈɡɹeɪsfəlnəs
gushingly ˈɡʌʃɪŋli
hiphop ˈhɪpˌhɑp
impolitely ˌɪmpəˈlaɪtli
indolence ˈɪndələns
infallibly ɪnˈfæləbli
insecurely ˌɪnsɪˈkjʊɹli
lamentation ˌlæmənˈteɪʃən
magnanimity ˌmæɡnəˈnɪməti
materialization məˌtɪɹiələˈzeɪʃən
naivety naɪˈivəti
naturalness ˈnætʃəɹəlnəs
obscurely əbˈskjʊɹli
omelette ˈɑmlət
operationalize ˌɑpəˈɹeɪʃənəˌlaɪz
physicality ˌfɪzɪˈkæləti
pillowcase ˈpɪloʊˌkeɪs
preregister pɹiˈɹɛdʒɪstɚ
prescriptive pɹɪˈskɹɪptɪv
problematize ˈpɹɑbləməˌtaɪz
protrusion pɹoʊˈtɹuʒən
randomization ˌɹændəməˈzeɪʃən
reductionist ɹɪˈdʌkʃənɪst
remonstrance ɹɪˈmɑnstɹəns
replicability ˌɹɛplɪkəˈbɪləti
reproducibility ˌɹipɹəˌdusəˈbɪləti
reprove ɹɪˈpɹuv
retrospection ˌɹɛtɹəˈspɛkʃən
slackly ˈslækli
stomachache ˈstʌməkˌeɪk
survivorship sɚˈvaɪvɚˌʃɪp
tautly ˈtɔtli
toothache ˈtuθˌeɪk
unclearly ʌnˈklɪɹli
unselfish ʌnˈsɛlfɪʃ
unwaveringly ʌnˈweɪvɚɪŋli
venomously ˈvɛnəməsli
washbowl ˈwɑʃˌboʊl
woodcarving ˈwʊdˌkɑɹvɪŋ
worktable ˈwɝkˌteɪbəl
""".strip().splitlines())
def ipa(term):
    if term in manual:return manual[term]
    if term in dictionary:return transcribe(dictionary[term])
    return " ".join(manual.get(t) or transcribe(dictionary[t]) for t in re.split("[ -]",term))

data={t:ipa(t) for t in sorted({term.lower() for group in catalog for term in group})}
assert all(part.count("ˈ")<=1 for value in data.values() for part in value.split())
assert all(re.fullmatch("[a-zɑæɔʌʊɪɛɝɡŋɹʃʒθðəɚˈˌ ]+",v) for v in data.values())
license=(root/'site/vocab-licenses/CMUdict.txt').read_text(encoding='utf8')
(root/'site/ipa-en.js').write_text('/* Derived from CMUdict.\n'+license+'*/\nwindow.StudyIPA=Object.freeze('+json.dumps(data,ensure_ascii=False,separators=(',',':'))+');\n',encoding='utf8',newline='\n')
print([len(group) for group in catalog],len(data))
