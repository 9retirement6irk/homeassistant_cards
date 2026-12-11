# Changelog

## 0.8.0 — 2026-12-11

- What to Wear has a settings gear (`tuning`), like Fragrance Picks: sliders, switches and pickers for the perfume picker. By default it shows Exploration, Use it up, Layering suggestions and Daily picks, leaving out any whose entity doesn't exist.
- What to Wear shows a **Layer with** suggestion under each pick (`layer_day_entity`, `layer_evening_entity`, `show_layer`), with a **Wear** button for the second bottle.
- A pick marked 🆕 shows as **Something new**, and the 🆕 no longer breaks matching the bottle.
- The settings rows are shared between Fragrance Picks and What to Wear.

## 0.7.2 — 2026-11-29

- Switching perfumes now shows. "Wearing it" on a bottle already worn today used to do nothing visible, because the card showed the first bottle worn today. The cards now follow the last bottle tapped (`wearing_entity`, default `input_text.wearing_now`, set by the feedback script): it gets a **Wearing now** tag and the card header, and other bottles worn today get **Switch to this**.

## 0.7.1 — 2026-11-28

- What to Wear, Perfume Collection and Perfume Stash show what a perfume is a dupe of (`Inspired by:` or `Dupe of:` line) under its name. `show_dupe: false` hides it.
- Perfume Collection's search also matches the dupe.
- Added a test suite (`npm test`): every card renders from its stub config, plus the perfume cards' picks, detail view, rating, finish, add, link box and stash counts.

## 0.7.0 — 2026-11-28

- New perfume cards for a personal collection kept in a todo list: **What to Wear**, **Perfume Collection** and **Perfume Stash**, with Parfumo bottle pictures, accords, longevity and sillage, and season and occasion votes.

## 0.6.x and earlier

- Home fragrance cards: Pura Mini, Room Fragrance, Stash, Inventory, Fragrance Picks and Fragrance Loaded, with candle support in 0.6.
