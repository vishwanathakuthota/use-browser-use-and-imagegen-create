# Isometric Theme Park Imagegen Pack

The game currently ships with procedural placeholder sprites inside `game.js`.

`imagegen` CLI is wired and validated in dry-run mode, but actual generation is blocked until `OPENAI_API_KEY` is present in this environment.

Use this command pattern:

```bash
python3 "$HOME/.codex/skills/.system/imagegen/scripts/image_gen.py" generate \
  --prompt "<PROMPT>" \
  --size 1024x1024 \
  --quality high \
  --out "<OUTPUT_PATH>"
```

## Art Direction Anchor Prompt

```
Use case: stylized-concept
Asset type: isometric simulation game sprites
Primary request: Premium cohesive isometric theme park art direction for a playful management game.
Scene/backdrop: clean transparent-free neutral background suitable for sprite extraction.
Subject: attractions, guest-scale scenery, and park infrastructure viewed in a consistent 2:1 isometric projection.
Style: polished hand-painted 3D illustration style, charming, readable, saturated but tasteful colors, soft ambient shadows.
Composition: single centered asset with generous margins and no clipping.
Lighting: bright overcast daylight, soft shadows, no dramatic contrast.
Constraints: strict isometric angle consistency, no perspective drift, no text labels, no watermark.
Negative: realistic photo textures, harsh outlines, noisy backgrounds, UI mockup framing.
```

## Asset Prompts

1. Carousel ride sprite:
`Create one isometric carousel attraction sprite for a premium theme park sim, ornate canopy, warm wood and gold details, clean silhouette.`

2. Ferris wheel ride sprite:
`Create one isometric ferris wheel sprite with elegant supports, visible gondolas, readable at small size, charming family-park look.`

3. Mini coaster sprite:
`Create one compact isometric roller coaster sprite with a short track loop and station platform, playful not extreme.`

4. Log flume sprite:
`Create one isometric log flume sprite with water channel, small drop, timber supports, family-friendly style.`

5. Drop tower sprite:
`Create one isometric drop tower sprite with clear tower silhouette, loading platform, colorful safety rails.`

6. Path tile atlas:
`Create an isometric tile atlas for park pathways: straight, corner, T-junction, cross-junction, queue lane variant, stone and warm paving style.`

7. Terrain tile atlas:
`Create an isometric terrain tile atlas for grass variants, dirt patch, flower grass, and shoreline edge transitions in cohesive park style.`

8. Water tile atlas:
`Create isometric water tile set with gentle animated-ready wave texture, edge blends for grass shoreline.`

9. Trees and bushes sheet:
`Create an isometric scenery sheet: 8 trees, 6 bushes, 4 flowerbeds, all matching one cohesive theme park art direction.`

10. Food stall set:
`Create isometric food stall sprites: burger stall, drink stall, dessert cart, each readable from distance and colorful.`

11. Service buildings:
`Create isometric small service buildings: restroom, first aid, maintenance hut, all with cohesive palette and simple footprints.`

12. Decoration props:
`Create isometric decoration set: lamps, benches, fountain, statue, archway sign frame (blank), planters.`

13. Guest icon portrait set:
`Create UI-ready illustrated circular icons for guest moods: happy, hungry, tired, frustrated, excited, clean-conscious; playful style.`

14. UI illustration panel art:
`Create a cozy isometric park-management UI illustration banner with guests enjoying rides, no text, readable at dashboard width.`
