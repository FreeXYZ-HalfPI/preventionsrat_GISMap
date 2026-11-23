# Ideas from similar projects (research list, 23 Nov 2026)

Only a list. Nothing here is built or planned. Licences and code status were **not** verified unless stated; check the repository before reusing anything. The web search found few complete open-source equivalents, so most entries are ideas from products and studies.

## Similar projects and what could be learned

| Project | What it is | Idea for the Präventionsatlas |
|---|---|---|
| [FixMyStreet](https://github.com/mysociety/fixmystreet) (mySociety, AGPL per project page) | Map-based problem reporting, used in many countries, adaptable to other report types | Routing a report to the responsible office by location; public status updates; "similar reports nearby" to avoid duplicates; forks such as [Sambruk/fixmystreet](https://github.com/Sambruk/fixmystreet) show localisation work |
| Klarschiff (Rostock/Schwerin; code reported on GitHub under [rostock](https://github.com/rostock) and [bfpi](https://github.com/bfpi), some repos archived, GPL v3 per a 2013 slide deck) | German municipal report app with citizen voting and a back office | Citizen "support this report" votes; separate back-office view for the Präventionsrat; German municipal workflow vocabulary |
| [Mängelmelder](https://apps.apple.com/de/app/m%C3%A4ngelmelder/id381986360) | Commercial nationwide service that any municipality can join | Not open source as far as found; useful as a competitor/partner: link or export reports instead of building a parallel channel |
| [Vital City NYC street-lighting map](https://vitalcity-nyc.github.io/street-lighting-map/) | Overlays crime complaints on NASA night-light grids (500 m cells); highlights cells with 20+ complaints | Satellite night-light brightness as a second lighting source next to OSM `lit=no`; grid cells for a hot-spot view; technical write-up is a good template for documenting method limits |
| [Sensafety, TU Berlin](https://sensafety.snet.tu-berlin.de) | Citizen-science app capturing perceived safety, shown on an interactive map | Closest to the `wahrnehmung` feature: short in-situ ratings, walk-along collection, evaluation protocol |
| [Safest Way, UCL](https://www.ucl.ac.uk/news/2025/dec/comment-whats-safest-way-walk-home-night-weve-created-ai-powered-app-shows-you) | Street-level safety score for walking at night from crime data, urban features, Mapillary and OSM | Street imagery (Mapillary) to check lighting and visibility instead of trusting OSM tags alone; route scoring rather than point scoring |
| [Safetipin](https://safetipin.com/methodology/) | Crowdsourced safety audits (lighting, visibility, people, transport, openness) plus night photo surveys; closed platform | A fixed audit checklist per place (the nine-parameter style) to make "Abendbegehung" results comparable |
| Mørkekort (Denmark) | Already cited in the project docs | Keep as the reference for the perception layer |
| OSM lighting tooling (see [OSM wiki: Key:lit](https://wiki.openstreetmap.org/wiki/Key:lit)) | Overpass queries that colour `lit=no`/`disused` vs. `lit=yes` | Show **unknown** (no `lit` tag) separately from **unlit**; the wiki says untagged ways mean no information, so the current map may under-report |
| Safe-Routes-to-School analyses from OSM + [Openrouteservice](https://openrouteservice.org) isochrones | Walking-time catchments instead of circles | Replace the 100/300 m circles by real walking isochrones; weight streets with missing sidewalks or high speed limits |

## Cross-cutting ideas collected

1. **Unknown vs. unlit:** treat missing `lit` as "unknown" and offer a mapping call-to-action (add `lit=*` in OSM during the evening walk). Feeds the existing OSM refresh loop.
2. **Isochrones for school zones** instead of radius circles.
3. **Second lighting source:** satellite night-light data or Mapillary imagery as a plausibility check.
4. **Report lifecycle:** public status, duplicate detection, supporter votes, routing to the right office, export to the city's own system.
5. **Standardised audit sheet** for evening walks so results across districts can be compared.
6. **Hot-spot grid** (fixed cells, minimum count before display) as an alternative to circles; the 3-answer threshold already follows this logic.
7. **Method documentation page** per layer (data, limits, what it is not), like the Vital City technical note.
8. **Fork-friendly packaging:** the FixMyStreet forks show that a clear configuration layer and localisation guide drive reuse; relevant for the planned second district.

## Gaps in this research

- No licence or maintenance status checked for Vital City, Sensafety, Safest Way or the Klarschiff repositories.
- Decidim, Maerker Brandenburg and other German city tools returned nothing useful in the search; a second pass by name is needed.
- GitHub topic searches (`safety-map`, `school-routes`, `citizen-reporting`) were not run, only web search.
