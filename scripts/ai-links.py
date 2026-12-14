#!/usr/bin/env python3
"""Regenera os botões "Pergunte à IA" do README a partir do prompt.

Edite o texto do bloco ```text entre os marcadores AI-PROMPT do README.md
e rode: python3 scripts/ai-links.py
"""
import re
from pathlib import Path
from urllib.parse import quote

README = Path(__file__).resolve().parent.parent / "README.md"

# (nome, URL sem o prompt, cor do badge, logo do simpleicons, cor do logo)
SERVICES = [
    ("ChatGPT", "https://chatgpt.com/?q=", "10A37F", None, "white"),
    ("Claude", "https://claude.ai/new?q=", "D97757", "claude", "white"),
    ("Gemini", "https://www.google.com/search?udm=50&q=", "8E75B2", "googlegemini", "white"),
    ("Grok", "https://grok.com/?q=", "000000", "x", "white"),
]


def badge(name, color, logo, logo_color):
    url = f"https://img.shields.io/badge/{quote(name)}-{color}?style=for-the-badge"
    if logo:
        url += f"&logo={logo}&logoColor={logo_color}"
    return url


def main():
    text = README.read_text(encoding="utf-8")
    match = re.search(r"<!-- AI-PROMPT:START -->.*?```text\n(.*?)\n```", text, re.S)
    if not match:
        raise SystemExit("Bloco do prompt não encontrado no README.md")
    prompt = quote(match.group(1).strip(), safe="")

    links = "\n".join(
        f'  <a href="{base}{prompt}"><img src="{badge(name, color, logo, logo_color)}" alt="Perguntar ao {name}"></a>'
        for name, base, color, logo, logo_color in SERVICES
    )
    text, count = re.subn(
        r"(<!-- AI-LINKS:START -->).*?(\n[ \t]*<!-- AI-LINKS:END -->)",
        lambda m: m.group(1) + "\n" + links + m.group(2),
        text,
        flags=re.S,
    )
    if count != 1:
        raise SystemExit("Marcadores AI-LINKS não encontrados no README.md")
    README.write_text(text, encoding="utf-8")
    print(f"{len(SERVICES)} links atualizados; maior URL: {max(len(s[1]) for s in SERVICES) + len(prompt)} caracteres")


if __name__ == "__main__":
    main()
