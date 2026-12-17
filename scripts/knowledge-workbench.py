#!/usr/bin/env python3
"""Build a local review queue. JSON output is editorial input, never a scoring file."""
import argparse
import csv
import gzip
import json
import os
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

USER_AGENT = "XiangbudaoKnowledge/1.0 (https://xiangbudao.online; curated quiz data)"
WIKIDATA = "https://www.wikidata.org/wiki/Special:EntityData/"
ZH_WIKI = "https://zh.wikipedia.org/w/api.php"
CEDICT_SOURCE = "https://www.mdbg.net/chinese/dictionary?page=cc-cedict"
SUBTLEX_SOURCE = "https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch"
ENTITY = re.compile(r"Q[1-9]\d*\Z")
CEDICT = re.compile(r"^(\S+) (\S+) \[\[?([^\]]+)\]\]? /(.+)/\s*$")


def request(url, payload=None, key=None):
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"
    if payload is not None:
        headers["Content-Type"] = "application/json"
    body = json.dumps(payload, ensure_ascii=False).encode() if payload is not None else None
    with urllib.request.urlopen(urllib.request.Request(url, body, headers), timeout=12) as response:
        return json.load(response)


def wikidata_entity(entity_id):
    if not ENTITY.fullmatch(entity_id):
        raise ValueError(f"invalid Wikidata item: {entity_id}")
    item = request(f"{WIKIDATA}{entity_id}.json")["entities"][entity_id]
    forms = []
    for language in ("zh", "zh-hans", "zh-hant", "zh-cn", "zh-tw", "en"):
        label = item.get("labels", {}).get(language)
        if label:
            forms.append(label["value"])
        forms.extend(alias["value"] for alias in item.get("aliases", {}).get(language, []))
    facts = {}
    for relation in ("P31", "P279"):
        claims = item.get("claims", {}).get(relation, [])
        values = [claim["mainsnak"].get("datavalue", {}).get("value") for claim in claims if claim["rank"] != "deprecated"]
        facts[relation] = [value["id"] for value in values if isinstance(value, dict) and "id" in value]
    return {
        "id": entity_id, "source": f"https://www.wikidata.org/wiki/{entity_id}",
        "zhwikiTitle": item.get("sitelinks", {}).get("zhwiki", {}).get("title"),
        "forms": list(dict.fromkeys(forms)), "claims": facts,
    }


def wikipedia_page(title):
    params = {
        "action": "query", "format": "json", "formatversion": 2, "redirects": 1,
        "titles": title, "prop": "redirects|categories", "rdnamespace": 0, "rdlimit": 30,
        "cllimit": 20, "clshow": "!hidden",
    }
    response = request(f"{ZH_WIKI}?{urllib.parse.urlencode(params)}")
    query = response.get("query", {})
    page = query.get("pages", [{}])[0]
    if not page.get("title") or page.get("missing"):
        raise ValueError(f"missing encyclopedia article: {title}")
    forms = [page["title"], *(row["title"] for row in page.get("redirects", []))]
    return {
        "title": page["title"],
        "source": f"https://zh.wikipedia.org/wiki/{urllib.parse.quote(page['title'].replace(' ', '_'))}",
        "forms": list(dict.fromkeys(forms)), "categories": [row["title"] for row in page.get("categories", [])],
    }


def corpus_lines(path):
    file = Path(path)
    if file.suffix == ".zip":
        with zipfile.ZipFile(file) as archive:
            members = [name for name in archive.namelist() if Path(name).suffix.lower() in ("", ".txt", ".tsv", ".csv", ".gz") and not name.endswith("/")]
            if not members:
                raise ValueError(f"no text file in {file.name}")
            member = max(members, key=lambda name: archive.getinfo(name).file_size)
            data = archive.read(member)
            if member.endswith(".gz"):
                data = gzip.decompress(data)
    else:
        data = file.read_bytes()
        if file.suffix == ".gz":
            data = gzip.decompress(data)
    for encoding in ("utf-8-sig", "gb18030"):
        try:
            return data.decode(encoding).splitlines()
        except UnicodeDecodeError:
            continue
    raise ValueError(f"unsupported encoding: {file.name}")


def cedict_matches(path, terms):
    records = {}
    for line in corpus_lines(path):
        matched = CEDICT.match(line)
        if not matched:
            continue
        traditional, simplified, pinyin, gloss = matched.groups()
        for term in {simplified, traditional} & terms:
            records.setdefault(term, []).append({
                "traditional": traditional, "simplified": simplified, "pinyin": pinyin,
                "senses": gloss.split("/"), "source": CEDICT_SOURCE, "license": "CC BY-SA 4.0",
            })
    return records


def subtitle_counts(path, terms):
    lines = corpus_lines(path)
    header_index = next(
        (i for i, line in enumerate(lines[:30]) if line.split("\t", 1)[0].strip().strip('"').casefold() in {"word", "words"}), None
    )
    if header_index is None:
        raise ValueError("SUBTLEX-CH expects the original tab-delimited word-frequency table")
    rows = csv.DictReader(lines[header_index:], delimiter="\t")
    headers = {name.strip().casefold(): name for name in rows.fieldnames or []}
    word_header = next((headers[k] for k in ("word", "words") if k in headers), None)
    count_header = next((headers[k] for k in ("w-count", "w_count", "wcount", "count", "frequency") if k in headers), None)
    if not word_header or not count_header:
        raise ValueError(f"unsupported SUBTLEX-CH columns: {list(headers)}")
    return {
        row[word_header]: int(float(row[count_header]))
        for row in rows if row.get(word_header) in terms and row.get(count_header)
    }


def collect(args):
    seeds = json.loads(Path(args.seeds).read_text(encoding="utf-8"))
    output = []
    for seed in seeds:
        row = {**seed, "status": "candidate", "evidence": {}, "errors": []}
        if not args.offline:
            try:
                if seed.get("wikidata"):
                    row["evidence"]["wikidata"] = wikidata_entity(seed["wikidata"])
            except (OSError, KeyError, ValueError) as error:
                row["errors"].append(f"Wikidata: {error}")
            try:
                title = seed.get("wikipedia") or row["evidence"].get("wikidata", {}).get("zhwikiTitle")
                if title:
                    row["evidence"]["zhwiki"] = wikipedia_page(title)
            except (OSError, KeyError, ValueError) as error:
                row["errors"].append(f"Chinese Wikipedia: {error}")
        forms = [seed["label"], *seed.get("forms", [])]
        for evidence in row["evidence"].values():
            forms.extend(evidence.get("forms", []))
        row["forms"] = list(dict.fromkeys(forms))
        output.append(row)
    terms = {form for row in output for form in row["forms"]}
    lexicon = cedict_matches(args.cedict, terms) if args.cedict else {}
    counts = subtitle_counts(args.subtlex, terms) if args.subtlex else {}
    for row in output:
        for source, values in (("cedict", lexicon), ("subtlex", counts)):
            annotations = {form: values[form] for form in row["forms"] if form in values}
            if annotations:
                row["evidence"][source] = annotations
        if "subtlex" in row["evidence"]:
            row["evidence"]["subtlexSource"] = SUBTLEX_SOURCE
    return output


def review(args):
    grouped = {}
    with Path(args.csv).open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            key = (row["question"], row["answer"], row["bank_version"])
            item = grouped.setdefault(key, {
                "question": row["question"], "answer": row["answer"], "bankVersion": row["bank_version"],
                "source": "player", "resolution": row.get("resolution"), "status": "candidate", "count": 0,
            })
            item["count"] += int(row["count"])
    return sorted(grouped.values(), key=lambda row: (-row["count"], row["question"], row["answer"]))


def llm(args):
    key = os.environ.get("OPENAI_API_KEY")
    model = os.environ.get("XIANGBUDAO_LLM_MODEL")
    if not key or not model:
        raise ValueError("set OPENAI_API_KEY and XIANGBUDAO_LLM_MODEL for this optional command")
    answer = {
        "type": "object",
        "properties": {
            "label": {"type": "string"}, "aliases": {"type": "array", "items": {"type": "string"}},
            "category": {"type": "string"}, "reason": {"type": "string"}, "sourceHint": {"type": "string"},
        },
        "required": ["label", "aliases", "category", "reason", "sourceHint"], "additionalProperties": False,
    }
    schema = {
        "type": "object",
        "properties": {"prompt": {"type": "string"}, "answers": {"type": "array", "items": answer}},
        "required": ["prompt", "answers"], "additionalProperties": False,
    }
    result = request("https://api.openai.com/v1/responses", {
        "model": model, "store": False, "max_output_tokens": 2400,
        "instructions": (
            "为中文知识竞猜提供少于十二个待审核候选答案和别名。若没有提供题干，可提供一道题。"
            "参考线索应便于人工核验，不能臆造文献。区分不同实体、歧义与语境。禁止给出玩家稀有度或当成已审定事实。"
        ),
        "input": json.dumps({"topic": args.topic, "prompt": args.prompt}, ensure_ascii=False),
        "text": {"format": {"type": "json_schema", "name": "knowledge_draft", "strict": True, "schema": schema}},
    }, key)
    if result.get("status") != "completed":
        raise ValueError(f"model did not complete: {result.get('status')}")
    messages = [item["text"] for row in result.get("output", []) for item in row.get("content", [])
                if item.get("type") == "output_text"]
    if len(messages) != 1:
        raise ValueError("model did not supply one structured draft")
    draft = json.loads(messages[0])
    return {"status": "candidate", "source": "llm", "prompt": draft["prompt"], "answers": draft["answers"][:12]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    sources = actions.add_parser("collect")
    sources.add_argument("seeds")
    sources.add_argument("--cedict")
    sources.add_argument("--subtlex")
    sources.add_argument("--offline", action="store_true", help="Read local inputs without Wikimedia requests.")
    pending = actions.add_parser("review")
    pending.add_argument("csv")
    model = actions.add_parser("llm")
    model.add_argument("--topic", required=True)
    model.add_argument("--prompt")
    args = parser.parse_args()
    try:
        result = {"collect": collect, "review": review, "llm": llm}[args.action](args)
    except (OSError, KeyError, ValueError) as error:
        print(f"knowledge workbench: {error}", file=sys.stderr)
        raise SystemExit(1)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
