"""A preview bot must see the card before running JavaScript or logging in."""
import sys
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from browser import serving, ROOT

class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            d = dict(attrs)
            self.meta[d.get("property") or d.get("name")] = d.get("content")

def verify(base):
    origin = "https://study.studioyeolmae.com/"
    for agent, path in [("kakaotalk-scrap/1.0",""), ("facebookexternalhit/1.1","?lang=ja&utm_source=threads"), ("Twitterbot/1.0","share/")]:
        with urlopen(Request(base+path,headers={"User-Agent":agent}), timeout=20) as res:
            parser=Tags()
            parser.feed(res.read().decode("utf8"))
            tags=parser.meta
        assert tags["og:title"]==tags["twitter:title"]=="열매스터디"
        assert tags["og:image"]==tags["twitter:image"]==origin+"study-share-v2.jpg"
        assert tags["og:image:secure_url"]==tags["og:image"]
        assert tags["og:image:alt"]==tags["twitter:image:alt"] and "귤" in tags["og:image:alt"]
        assert tags["og:image:width"]=="1200" and tags["og:image:height"]=="630"
        assert tags["twitter:card"]=="summary_large_image"
        with urlopen(Request(base+"study-share-v2.jpg",headers={"User-Agent":agent}),timeout=20) as res:
            assert res.status==200 and res.headers.get_content_type()==tags["og:image:type"]=="image/jpeg"
            data=res.read()
            assert data==(ROOT/"site/study-share-v2.jpg").read_bytes() and len(data)<1000000
            start=data.index(b"\xff\xc0")
            assert data[start+5:start+9]==bytes.fromhex("027604b0")
    print("SHARE_OK static metadata, 3 bot user agents, public 1200x630 JPEG")

if __name__=="__main__":
    if len(sys.argv)>1: verify(sys.argv[1])
    else:
        with serving() as url: verify(url)
