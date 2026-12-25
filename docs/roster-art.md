# Dedicated roster artwork

All 150 general-roster lineages have dedicated full-body artwork for their three named forms: 450 form images. Each lineage resolves to its own transparent 768×256 WebP atlas, with three 256×256 cells in progression order.

## Evolution progression review

The completed review covers all 150 lineages and 450 forms. It selected 144 lineages for replacement, producing 432 reworked form images. The six retained lines already have substantial transformations: #15 Jarjell, #17 Kilnwarden, #18 Torrentreed, #19 Cinerwraith, #20 Glasswhorl and #32 Lacquertor.

Reworked lines use versioned `-v4.webp` filenames. Designs retain their creature identity, materials, palette and canonical Types while changing body proportions, silhouette, posture and defining structures. Examples include Kilnscale’s curled pup → low crawler → upright armored sentinel, Aurelattice’s hatchling → articulated guardian → six-winged mechanism, and Mycogaze’s eye capsule → walking fungal ring → spreading mycelial organism. Size and ornament alone were not accepted as meaningful transformations.

`roster-evolution-review.json` records every decision, all three stage descriptions, source and packed-image hashes, extraction bounds, and completion status. `roster-evolution-prompts.json` records the OpenAI image_gen design prompts and any finishing prompt used to correct a background. Full-resolution generation-source filenames are provenance, not runtime dependencies; the game consumes only the packed atlases.

Kilnwarden retains its vertical fire-and-darkness eye. Lacquertor retains four long bulky arms, its hunchback and natural boulder mantle. Other requested monstrous features are preserved, including Gloomglen’s boar head and Wraithspire’s two heads. Form-specific anatomy follows the observed artwork when an evolution changes its body plan or limb structure.

## Approved anatomy and identity review

The subsequent review of all 450 forms selected 74 lineages for correction. Their three-form previews from `Spirimon_Anatomy_Identity_Art_Review.pdf` are now packed as `-v5.webp` atlases. The pass clarifies accidental anatomy and muddled surfaces, makes personhood traits readable, and retains deliberate surreal spirit features. The final approved Mistralwisp preview has two arms in every form; its form anatomy now matches that image. Nectarplume uses a mammalian anteater snout, and Zephyrtap has separate rounded toes.

`roster-art-review-v5.json` records the 74 selected lineages, source identities and hashes, extraction bounds, previous paths, and new atlas hashes. `tools/pack-reviewed-art.py` packs those approved sources without redrawing them. New atlas paths refresh existing journeys through the standard roster migration.

## Existing journeys

### Selected Form 3 refinements (revision 8)

The approved update replaces only Form 3 of Zephyrwarg, Lepidact, Kestregel,
Astralume, Runemorph, Strangallop, Hollowgraven, Sepulgron, Basilith, Onyxodon,
and Tundravor. Gelamour is excluded. Each selected creature has a transparent
front sprite and an authored matching rear view. Front atlases use `-v8.webp`;
rear atlases live in `assets/battle-back-v8/` so historical review sources stay
intact and browser caches cannot mix the old and new designs.

`roster-art-review-v8.json` records approved reference identities, prompts,
source bounds, hashes and the decoded-pixel verification that Forms 1 and 2
remain unchanged in both views. `tools/pack-approved-form3.mjs` only separates,
fits and packs finished image_gen art. It locates the actual gap between views
instead of cutting a tail at the nominal midpoint. The current rear-frame audit
reads the shipped revision map. Form 3 companion rigs follow the observed new
body plans, preserving Lepidact's four arms and the giants' bipedal stance.

Existing journeys and imported backups receive the current atlas paths, descriptions and form anatomy automatically. Individual IDs, forms, levels, resources, bonds, cooldowns, equipment and techniques are preserved. Old procedural PNG caches are discarded for roster species with dedicated atlases. Unfinished generated lineages stay outside new encounters until their own finished artwork is supplied. Existing owned unfinished lineages retain their identities and the mystery sprite while their artwork is repaired.

## Packing and validation

`tools/pack-evolution-art.py` accepts a JSON manifest of numbered source images and prompts. It mechanically separates and scales all three forms together without redrawing their designs. Transparent columns are preferred; connected-body extraction preserves tails, wings and effects whose horizontal extents overlap. Packing uses Pillow and NumPy, with SciPy for that fallback.

`tools/audit-roster-art.py` verifies every atlas, its dimensions and alpha channel, distinct lineage and form images, nonempty cells, and transparent borders. `roster-art-audit.json` records the resulting hashes and bounds for all 450 cells. Runtime tests also cover artwork selection, saved-game migration and the compiled game bundle.
