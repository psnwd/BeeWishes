christmas-tree.glb
==================

Base model: "Decorated Christmas Tree" (LOD1) by tevy.dev
Source: https://tevy.dev/models/christmas-tree
License: CC0 1.0 Universal (public domain)

Rebuilt for BeeWishes:
- removed straw star/goat ornaments, red thread and steel stand
- removed unused wind/vertex-colour attributes
- needle colour map converted to neutral grayscale for runtime glaze tinting
- needle colour/alpha map kept at full 1024x1024 (WebP) and normal map at 512x512
  (WebP) for crisp foliage on high-DPI screens
- branch/bark maps transcoded to small WebP, geometry quantized and meshopt-compressed
