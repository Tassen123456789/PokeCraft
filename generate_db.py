#!/usr/bin/env python3
"""
Kjør dette én gang: python3 generate_db.py
Lager pokemon_db.json (~2MB) som appen bruker istedenfor API-kall.
Tar ca 3-5 minutter. Trengs kun å kjøres på nytt om du vil oppdatere.
Krever Python 3 (ingen ekstra pakker).
"""
import urllib.request, json, sys, time

BASE = "https://pokeapi.co/api/v2"

def fetch(url, retries=3):
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "PokeroguHelper/1.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                return json.loads(r.read())
        except Exception as e:
            if attempt == retries - 1:
                raise
            time.sleep(1)

print("Henter pokemon-liste...")
data = fetch(f"{BASE}/pokemon?limit=1025&offset=0")
entries = data["results"]
print(f"Fant {len(entries)} Pokémon. Starter nedlasting...\n")

results = []
errors = []

for i, e in enumerate(entries):
    try:
        p = fetch(e["url"])
        id_ = p["id"]
        types = [t["type"]["name"] for t in p["types"]]
        stats = {s["stat"]["name"]: s["base_stat"] for s in p["stats"]}
        bst = sum(stats.values())
        abilities = [{"name": a["ability"]["name"], "hidden": a["is_hidden"]} for a in p["abilities"]]
        moves = [m["move"]["name"] for m in p["moves"]]
        results.append({
            "id": id_, "name": p["name"],
            "types": types, "stats": stats, "bst": bst,
            "abilities": abilities, "moves": moves,
            "height": p["height"], "weight": p["weight"]
        })
        if (i + 1) % 100 == 0 or i == 0:
            pct = round((i+1)/len(entries)*100)
            bar = "█" * (pct//5) + "░" * (20 - pct//5)
            print(f"  [{bar}] {pct}% ({i+1}/{len(entries)}) – sist: {p['name']}")
    except Exception as ex:
        errors.append(e["name"])
        print(f"  ⚠ Hopper over {e['name']}: {ex}")

out = json.dumps(results, separators=(",", ":"), ensure_ascii=False)
with open("pokemon_db.json", "w", encoding="utf-8") as f:
    f.write(out)

size_kb = len(out.encode()) // 1024
print(f"\n✓ Ferdig! {len(results)} Pokémon lagret i pokemon_db.json ({size_kb} KB)")
if errors:
    print(f"  Feil på {len(errors)}: {', '.join(errors)}")
print("\nÅpne index.html i nettleseren din – appen er nå lynrask!")
