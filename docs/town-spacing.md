# World areas and settlements

The world layout is generated in stable 12 × 12 map-square planning sectors. Each existing map square is 48 × 36 terrain tiles. Entire features are placed before terrain is drawn, with a grassland gap between separate features; later features cannot overwrite, truncate or merge them.

| Feature | Sizes in world-map squares | Selection weights |
| --- | --- | --- |
| Water | 1, 4, 16, 32 | 60%, 25%, 10%, 5% |
| Forest | 1, 4, 16, 32 | 60%, 25%, 10%, 5% |
| Settlements | Hamlet 1, Village 4, Town 12, City 16 | 60%, 25%, 10%, 5% |

One-square features are 1 × 1; four-square features are 2 × 2; sixteen-square features are 4 × 4. Thirty-two-square wilderness features are 8 × 4 or 4 × 8. Towns are 4 × 3 or 3 × 4. A feature that cannot fit is omitted rather than cut down or given another size. This makes the largest wilderness features rarer still in crowded sectors. The starting hamlet is always Mossveil Crossing at 0,0.

Water takes priority over every old road, terrace and decoration rule, including map borders. The character can swim without a learned Technique, with the existing swimming pace and encounter pressure; eligible companions retain their swimming transport. Forests use seeded spanning mazes with grass corridors, tree walls and matching exits on all four edges. Shrines, cave mouths and faction camps cannot block those corridors. Small groves remain in ordinary wilderness.

Settlement districts share one identity and count as one settlement for level progression. Each settlement has at most one Shrine. Larger settlements include market, craft, garden, residential and farm districts. Taverns, farmhouses, storehouses and marketplaces have furnished interiors, reachable exits and local NPCs. The established material atlases, furniture, façades and lantern lighting are reused.

World layout revision 2 intentionally resets older journeys once, as requested. Boot, backup import and recovery loading all enforce the revision. A current-revision save retains subsequent progress and does not reset again. The reset clears old terrain, parties, inventory, quests, battles, discoveries and progression by starting a fresh journey with the same world seed.


Traveling trainers are seeded per 48 × 36 map square. Routes select 0 / 1 / 2 / 3 trainers with 15% / 50% / 30% / 5% weights; forests select 0 / 1 / 2 with 20% / 55% / 25%; water selects 0 / 1 / 2 swimmers with 35% / 50% / 15%. Placement can reduce the count if no suitable space exists. They stand at least ten tiles apart, away from borders and services, face clear stretches of trail or water, and leave the two-wide maze lanes passable. Forest scouts, beekeepers and gardeners, traveling couriers and mapmakers, and swimmers have appropriate class dialogue. Swimmers use the existing clipped character artwork and ripples, and both wandering and challenge approaches stay on water. Sight challenges require the player to be on the same travel medium.

Outside settlements, trainers and their defeated state persist across reloads and day/night changes. Existing wilderness patrols are retained when the added population is applied; accepted approaches finish before migration. This trainer-population update does not reset the journey. Settlement enemy patrols retain their existing 1–3 members and refresh at dawn and dusk.
