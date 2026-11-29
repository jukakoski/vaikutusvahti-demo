"""Sokkoarvioinnin taulukkopohja ja täytettyjen rivien muunnos vertailuajoa varten."""
import argparse
import csv
import json
import subprocess
from pathlib import Path

STAGES = {"intake": "Lähtötiedot", "screen": "DPIA-seulonta", "risk": "Riskit ja suojatoimet"}
COLUMNS = ["Tunnus", "Vaihe", "Lomake", "Löydökset", "Perustelu", "Arvioija"]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("toiminto", choices=["pohja", "lue"])
parser.add_argument("tiedosto", type=Path)
args = parser.parse_args()

if args.toiminto == "pohja":
    cases = Path(__file__).with_name("cases.jsonl").read_text(encoding="utf-8").splitlines()
    fields = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import {fields} from './src/case.ts'; console.log(JSON.stringify(fields))"],
        cwd=Path(__file__).resolve().parents[2], text=True))
    with args.tiedosto.open("x", newline="", encoding="utf-8-sig") as out:
        writer = csv.writer(out, delimiter=";")
        writer.writerow(COLUMNS)
        for line in cases:
            case = json.loads(line)
            lines = []
            for key, label, *_ in fields:
                value = case["idea"].get(key)
                if value is None or value == [] or value == "":
                    description = "Ei annettu"
                elif isinstance(value, list):
                    description = ", ".join(value)
                elif isinstance(value, bool):
                    description = "Kyllä" if value else "Ei"
                else:
                    description = str(value)
                lines.append(f"{label} = {description}")
            writer.writerow([case["id"], STAGES[case["stage"]], "\n".join(lines), "", "", ""])
else:
    with args.tiedosto.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source, delimiter=";")
        if reader.fieldnames != COLUMNS:
            parser.error("Tarkista sarakkeet ja puolipiste-erotin.")
        for row in reader:
            value = row["Löydökset"].strip()
            labels = None
            if value:
                labels = [] if value == "0" else [label.strip() for label in value.split(",")]
            print(json.dumps({"id": row["Tunnus"], "labels": labels, "analysis": row["Perustelu"],
                              "reviewer": row["Arvioija"]}, ensure_ascii=False))
