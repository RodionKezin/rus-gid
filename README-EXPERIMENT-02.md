RUS GID — EXPERIMENT 02

This archive is based on the supplied Rus Gid project. The homepage first screen has been rebuilt around a real Three.js extruded map generated from the project's existing Russia outline.

Changes in this experiment:
- Replaced the previous paper-atlas split hero with a destination-first layout.
- Removed pointer tilt and scroll displacement completely. The map is stable; selection changes the highlighted destination only.
- Replaced IBM Plex Condensed / IBM Plex Mono and micro-label styling with a single Cyrillic-capable type family (Commissioner), normal case text, and a clearer reading hierarchy.
- Removed the coordinate grid, large watermark, fake coordinates, and vertical submit label.
- Kept the trip form IDs and existing submit handler so the current AI trip flow still receives the destination and format.
- Kept every existing inner page and shared project file.

The Three.js scene loads from jsDelivr and Google Fonts loads from Google Fonts. If WebGL or the module cannot load, a static SVG map fallback remains visible. Open index.html through a local static server for best module compatibility.

The 3D map is an artistic model built from the outline already included in the project, not a navigational map. The actual 2GIS map remains on map.html.
