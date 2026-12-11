const ART = {
  Home: { key: 'world-courtyard', grade: 'home' },
  Map: { key: 'world-map', grade: 'map' },
  Mirab: { key: 'world-stages', frame: 0, grade: 'mission' },
  School: { key: 'world-stages', frame: 1, grade: 'mission' },
  Courtyard: { key: 'world-stages', frame: 2, grade: 'mission' },
  Abpari: { key: 'world-stages', frame: 3, grade: 'mission' },
  Garden: { key: 'world-stages', frame: 4, grade: 'mission' },
  Bazaar: { key: 'world-stages', frame: 5, grade: 'mission' },
  Festival: { key: 'world-courtyard', grade: 'mission' },
  Team: { key: 'world-courtyard', grade: 'map' },
  Challenge: { key: 'world-map', grade: 'mission' }
};

const lighting = {
  home: [[0, 0.54], [0.26, 0.12], [0.53, 0.09], [1, 0.88]],
  map: [[0, 0.64], [0.24, 0.32], [0.63, 0.28], [1, 0.77]],
  mission: [[0, 0.8], [0.24, 0.63], [0.54, 0.26], [0.75, 0.36], [1, 0.83]]
};

export function loadWorldArt(scene) {
  const asset = (name) => new URL(`../sprites/${name}.webp`, import.meta.url).href;
  scene.load.image('world-courtyard', asset('mashhad-courtyard'));
  scene.load.image('world-map', asset('mashhad-map'));
  scene.load.spritesheet('world-stages', asset('mashhad-stages'), {
    frameWidth: 512,
    frameHeight: 512
  });
}

export function hasWorldArt(scene) {
  return Boolean(ART[scene.sys.settings.key]);
}

function lightingTexture(scene, grade) {
  const key = `world-lighting-${grade}`;
  if (scene.textures.exists(key)) return key;

  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  for (const [stop, opacity] of lighting[grade]) {
    gradient.addColorStop(stop, `rgba(5, 23, 28, ${opacity})`);
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  scene.textures.addCanvas(key, canvas);
  return key;
}

export function paintWorld(scene) {
  const art = ART[scene.sys.settings.key];
  const { width, height } = scene.scale.gameSize;
  const world = scene.add.container(0, 0);

  world.add(scene.add.rectangle(width / 2, height / 2, width, height, 0x12323b));
  if (scene.textures.exists(art.key)) {
    const image = scene.add.image(width / 2, height / 2, art.key, art.frame);
    image.setScale(Math.max(width / image.width, height / image.height));
    world.add(image);
  }

  const shade = scene.add.image(width / 2, height / 2, lightingTexture(scene, art.grade));
  shade.setDisplaySize(width, height);
  world.add(shade);
  return world;
}

// Dark glass keeps controls legible over the room and map artwork.
export function paintGlass(scene, x, y, width, height, radius = 24, opacity = 0.79) {
  const glass = scene.add.graphics();
  glass.fillStyle(0x031c22, 0.25);
  glass.fillRoundedRect(x, y + 6, width, height, radius);
  glass.fillStyle(0x0b3038, opacity);
  glass.fillRoundedRect(x, y, width, height, radius);
  glass.lineStyle(1, 0xe9c287, 0.52);
  glass.strokeRoundedRect(x + 0.5, y + 0.5, width - 1, height - 1, radius);
  return glass;
}
