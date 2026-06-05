# ⚔️ PokéCraft – Pokémon Team Builder for Pokérouge and competitive Pokémon

The ultimate companion app for [Pokérogue](https://pokerogue.net). Build and analyze your team, compare Pokémon stats, check type matchups, and plan your moves – all in one place.

🌐 **Live:** [Tassen123456789.github.io/pokecraft](https://Tassen123456789.github.io/pokecraft)  
☕ **Support:** [ko-fi.com/pokecraft](https://ko-fi.com/pokecraft)

---

## Features

- 📖 **Full Pokédex** – All 1025 Pokémon with stats, abilities, type matchups and moves
- 🛡️ **Team Builder** – Build your team and see weakness analysis + suggestions
- ⚖️ **Pokémon Comparison** – Compare two Pokémon stat by stat with visual bars
- ⚔️ **Team vs Team** – Analyze your team against an opponent's, see threats and opportunities
- 🥚 **Pokérogue Egg Moves** – Exclusive moves only available in Pokérogue
- 🔄 **Evolution Chains** – Browse and click through full evolution families
- 🌍 **Mega / Gigantamax / Regional forms** – Switch between all alternate forms
- 🌐 **10 languages** – Norwegian, English, German, French, Spanish, Italian, Portuguese, Japanese, Korean, Chinese

---

## Setup

### Quick start (online)
Just open the live link above. No installation needed.

### Run locally
1. Clone or download this repo
2. Place these files in the same folder:
   - `app.js`
   - `data.js`
   - `generate_db.py`
   - `index.html`
   - `README.md`
   - `style.css`
3. Generate the database (one time only):
   - Open `Make PokéCraft database.html` in your browser
   - Click **Start** and wait ~1-2 minutes
   - Download `pokemon_db.js` and place it in this folder
4. Open `index.html` in your browser

> **Why the database step?** The app loads all Pokémon data locally for instant performance. Without `pokemon_db.js` it falls back to the PokéAPI (slow).

---

## Tech Stack

Pure HTML, CSS, and vanilla JavaScript. No frameworks, no build step, no dependencies.  
Data from [PokéAPI](https://pokeapi.co) · Sprites from [PokeAPI sprites](https://github.com/PokeAPI/sprites)

---

## Support

If PokéCraft helps your Pokérogue runs, consider buying me a coffee! ☕  
[ko-fi.com/YOUR_KOFI_USERNAME](https://ko-fi.com/YOUR_KOFI_USERNAME)

---

## Disclaimer

PokéCraft is a fan project. Pokémon and all related names are trademarks of Nintendo / The Pokémon Company. This project is not affiliated with or endorsed by Nintendo, Game Freak, or The Pokémon Company.
