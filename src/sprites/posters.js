// The characters' own pictures come as posters: the company's name and logo at
// the top and the name of the character at the bottom. Cutting a poster keeps
// the character alone, in the 20 by 26 shape of the drawn mascots, so every
// screen can show either of them in the same place.

const FIT_W = 260;
const FIT_H = 338;

/// Cuts the poster into `key`; answers false when the picture is not there.
export function cutPoster(scene, source, key) {
  const texture = scene.textures.get(source);
  if (!texture || texture.key !== source) return false;

  const image = texture.getSourceImage();
  const width = image.width || image.naturalWidth;
  const height = image.height || image.naturalHeight;
  if (!width || !height) return false;

  // The logo sits at the top of the poster and the name band at the bottom, so
  // the character is taken from the middle of the picture.
  const cutX = width * 0.06;
  const cutY = height * 0.16;
  const cutWidth = width * 0.88;
  const cutHeight = height * 0.66;

  const canvas = document.createElement('canvas');
  canvas.width = FIT_W;
  canvas.height = FIT_H;

  const context = canvas.getContext('2d');
  const scale = Math.min(FIT_W / cutWidth, FIT_H / cutHeight);
  const drawWidth = cutWidth * scale;
  const drawHeight = cutHeight * scale;

  context.drawImage(
    image,
    cutX,
    cutY,
    cutWidth,
    cutHeight,
    (FIT_W - drawWidth) / 2,
    (FIT_H - drawHeight) / 2,
    drawWidth,
    drawHeight
  );

  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
  return true;
}
