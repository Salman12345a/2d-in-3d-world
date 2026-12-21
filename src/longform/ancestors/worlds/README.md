# Worlds Directory (`worlds/`)

Place one module per distinct 3D world required by the story script, e.g.:
- `world_01_village.ts`
- `world_02_forest_road.ts`
- `world_03_palace_hall.ts`

Each module returns a `THREE.Group` (`root`) + its lighting/mood preset so `Scene` can toggle
`group.visible = (activeWorld === id)` seamlessly at the midpoint of each `5-7f` `whip_pan`
transition while keeping camera tracking 100% continuous inside every single world.
