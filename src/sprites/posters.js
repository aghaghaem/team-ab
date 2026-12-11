// Match the 20-by-26 proportions the game's character slots already use.

const FIT_W = 260;
const FIT_H = 338;

export function setCharacterPortrait(scene, source, key) {
  const texture = scene.textures.get(source);
  if (!texture || texture.key !== source) return false;

  const image = texture.getSourceImage();
  const width = image.width || image.naturalWidth;
  const height = image.height || image.naturalHeight;
  if (!width || !height) return false;

  const canvas = document.createElement('canvas');
  canvas.width = FIT_W;
  canvas.height = FIT_H;

  const context = canvas.getContext('2d');
  const scale = Math.max(FIT_W / width, FIT_H / height);
  const drawWidth = width * scale;
  const drawHeight = height * scale;

  if (typeof context.roundRect === 'function') {
    context.roundRect(0, 0, FIT_W, FIT_H, 24);
    context.clip();
  }

  context.drawImage(
    image,
    (FIT_W - drawWidth) / 2,
    (FIT_H - drawHeight) / 2,
    drawWidth,
    drawHeight
  );

  scene.textures.addCanvas(key, canvas);
  return true;
}
