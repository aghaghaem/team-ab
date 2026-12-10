// The water company's mark: a rounded blue plate with three wave bands and the
// white circle, drawn on a canvas so the curves stay smooth.

export function createLogoTexture(scene, key = 'logo-water', size = 256) {
  if (scene.textures.exists(key)) return key;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rounded square, clipped so the waves fill it edge to edge.
  const radius = size * 0.23;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.arcTo(size, 0, size, size, radius);
  ctx.arcTo(size, size, 0, size, radius);
  ctx.arcTo(0, size, 0, 0, radius);
  ctx.arcTo(0, 0, size, 0, radius);
  ctx.closePath();
  ctx.save();
  ctx.clip();

  ctx.fillStyle = '#0b4f8f';
  ctx.fillRect(0, 0, size, size);

  const bands = [
    { color: '#9ad6f5', start: 0.02, lift: 0.16 },
    { color: '#2f9ad6', start: 0.26, lift: 0.15 },
    { color: '#155f9e', start: 0.52, lift: 0.14 }
  ];

  for (const band of bands) {
    const y = size * band.start;
    const lift = size * band.lift;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y - lift, size * 0.66, y + lift, size, y - lift * 0.35);
    ctx.lineTo(size, size);
    ctx.lineTo(0, size);
    ctx.closePath();
    ctx.fillStyle = band.color;
    ctx.fill();
  }

  // The white circle sits over the waves, bottom left, like the company mark.
  ctx.beginPath();
  ctx.arc(size * 0.3, size * 0.71, size * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
  scene.textures.addCanvas(key, canvas);
  return key;
}
