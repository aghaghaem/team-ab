// Pixel art is code: a sprite is a matrix of palette values that is painted
// once into a canvas texture. Nothing here loads an image file.

/// Renders a matrix of palette values to a canvas texture named `key`.
/// Palette index 0 and any null entry is transparent.
export function renderPixelArt(scene, pixels, palette, key, scale = 4) {
  if (scene.textures.exists(key)) return;

  const height = pixels.length;
  const width = pixels[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = pixels[y][x];
      if (value === 0 || palette[value] == null) continue;
      ctx.fillStyle = cssColor(palette[value]);
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  scene.textures.addCanvas(key, canvas);
  crispPixels(scene, key);
}

/// Turns rows of characters into a palette matrix. `legend` maps each character
/// to a colour, and a null colour means transparent.
export function spriteFromLegend(legend, rows) {
  const characters = Object.keys(legend);
  const palette = characters.map((character) => legend[character] ?? null);
  const index = new Map(characters.map((character, position) => [character, position]));

  const pixels = rows.map((row) => {
    const line = [];
    for (const character of row) line.push(index.get(character) ?? 0);
    return line;
  });

  return { pixels, palette };
}

// Keeps the blocky edges sharp when a small texture is drawn large.
function crispPixels(scene, key) {
  const texture = scene.textures.get(key);
  const mode = Phaser.Textures.FilterMode;
  if (texture && mode && typeof texture.setFilter === 'function') {
    texture.setFilter(mode.NEAREST);
  }
}

function cssColor(value) {
  return `#${value.toString(16).padStart(6, '0')}`;
}
