// The cartoon map of the neighborhoods: five stops around Mashhad and the
// neighborhood party, which opens once every stop is solved.

import {
  COLORS,
  label,
  makeButton,
  makeTopBar,
  paintSky,
  confirmCard,
  showToast
} from '../ui/ui.js';
import { STAGES, FINALE, TEAM, isUnlocked, isGoldenTeam } from '../game/stages.js';
import { loadProgress, resetProgress } from '../game/state.js';

/// The three members whose art is the same droplet get a colour of their own.
const TINTS = {
  abyar: 0xa8e0c0,
  abpari: 0xc0a6e8,
  abino: 0x9fd6c8
};

export class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  init() {
    this.progress = loadProgress();
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));

    // A keyboard walks the map the way a finger does: Escape goes home, and
    // Enter or Space opens the first neighborhood still to be solved.
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Home'));
    this.input.keyboard.on('keydown-ENTER', () => this.openFirstOpenStage());
    this.input.keyboard.on('keydown-SPACE', () => this.openFirstOpenStage());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  openFirstOpenStage() {
    const index = STAGES.findIndex((stage) => !this.progress.done.includes(stage.id));
    this.openStage(index === -1 ? 0 : index);
  }

  openStage(index) {
    if (!isUnlocked(this.progress, index)) {
      showToast(this, 'اول محلهٔ قبلی را کامل کن.');
      return;
    }

    const stage = STAGES[index];
    if (this.progress.done.includes(stage.id)) {
      showToast(this, 'این محله را حل کردی؛ آفرین!');
      return;
    }
    if (stage.id === 'home') {
      this.scene.start('Mirab');
      return;
    }
    if (stage.id === 'school') {
      this.scene.start('School');
      return;
    }
    if (stage.id === 'yard') {
      this.scene.start('Courtyard');
      return;
    }
    if (stage.id === 'abpari') {
      this.scene.start('Abpari');
      return;
    }
    if (stage.id === 'garden') {
      this.scene.start('Garden');
      return;
    }
    if (stage.id === 'bazaar') {
      this.scene.start('Bazaar');
      return;
    }

    showToast(this, 'این محله در گام بعدی ساخته می‌شود.');
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xeef9f1, 0xe7f6ea, 0xe0f3e5, 0xd9f0e0]));

    // Every rebuild gets its own token, so a celebration from the screen
    // before cannot fall onto the new one.
    this.confettiToken = (this.confettiToken ?? 0) + 1;

    const bar = makeTopBar(this, {
      title: 'نقشهٔ محله‌ها',
      drops: this.progress.drops,
      onBack: () => this.scene.start('Home')
    });
    this.root.add(bar);

    // The map itself: a warm paper panel with the route drawn on it.
    const panelTop = 64;
    const panelHeight = h - panelTop - 16;
    const panelWidth = Math.min(w - 22, 560);

    const paper = this.add.graphics();
    paper.fillStyle(COLORS.sand, 1);
    paper.fillRoundedRect(w / 2 - panelWidth / 2, panelTop, panelWidth, panelHeight, 26);
    paper.lineStyle(3, COLORS.sandDark, 1);
    paper.strokeRoundedRect(
      w / 2 - panelWidth / 2 + 1.5,
      panelTop + 1.5,
      panelWidth - 3,
      panelHeight - 3,
      25
    );
    this.root.add(paper);

    this.paintMapDecor(w, panelTop, panelWidth, panelHeight);

    const stops = this.placeStops(w, panelTop, panelWidth, panelHeight);
    this.paintRoute(stops);

    STAGES.forEach((stage, index) => this.paintStage(stage, index, stops[index]));

    const allDone = STAGES.every((stage) => this.progress.done.includes(stage.id));
    this.paintFinale(stops[STAGES.length], allDone);

    // Every neighborhood solved: paper confetti falls over the map.
    if (allDone) {
      this.spawnConfetti(this.confettiToken, w, panelTop, panelWidth, panelHeight);
    }

    const rowWidth = Math.min(panelWidth - 48, 340);
    const rowY = panelTop + panelHeight - 44;
    const rowRight = w / 2 + rowWidth / 2;
    const gap = 8;
    const reportWidth = Math.round(rowWidth * 0.44);
    const guideWidth = Math.round(rowWidth * 0.24);
    const restartWidth = rowWidth - reportWidth - guideWidth - gap * 2;

    const report = makeButton(this, {
      width: reportWidth,
      height: 44,
      radius: 22,
      text: 'کارنامهٔ آب من',
      bg: COLORS.teal,
      size: 13,
      onTap: () => this.scene.start('Report')
    });
    report.setPosition(rowRight - reportWidth / 2, rowY);
    this.root.add(report);

    const guide = makeButton(this, {
      width: guideWidth,
      height: 44,
      radius: 22,
      text: 'راهنما',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 12,
      onTap: () => this.scene.start('Guide')
    });
    guide.setPosition(rowRight - reportWidth - gap - guideWidth / 2, rowY);
    this.root.add(guide);

    const restart = makeButton(this, {
      width: restartWidth,
      height: 44,
      radius: 22,
      text: 'شروع از اول',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 10,
      onTap: () => this.confirmRestart()
    });
    restart.setPosition(
      rowRight - reportWidth - gap - guideWidth - gap - restartWidth / 2,
      rowY
    );
    this.root.add(restart);
  }

  /// Where the five stops and the party sit: a zig-zag down a tall map, or one
  /// row across it when the panel is short and wide.
  placeStops(w, panelTop, panelWidth, panelHeight) {
    const total = STAGES.length + 1;
    const left = w / 2 - panelWidth / 2;
    const top = panelTop + 48;
    const bottom = panelTop + panelHeight - 108;
    const available = bottom - top;
    const placements = [];

    if (available / (total - 1) >= 82) {
      const spread = Math.min(panelWidth * 0.23, 92);
      for (let index = 0; index < total; index++) {
        const direction = index % 2 === 0 ? -1 : 1;
        placements.push({
          x: w / 2 + direction * spread,
          y: top + (index * available) / (total - 1),
          radius: 30,
          iconSize: 28,
          nameSize: 15,
          nameX: direction * 40,
          nameY: 0,
          nameOriginX: direction === -1 ? 0 : 1,
          nameOriginY: 0.5,
          wrap: 0,
          side: direction
        });
      }
      return placements;
    }

    const slot = panelWidth / total;
    const radius = Math.min(26, Math.max(15, slot * 0.3));

    for (let index = 0; index < total; index++) {
      placements.push({
        x: left + slot * (index + 0.5),
        y: top + available / 2,
        radius,
        iconSize: radius * 0.95,
        nameSize: Math.max(10, Math.min(13, slot * 0.18)),
        nameX: 0,
        nameY: radius + 8,
        nameOriginX: 0.5,
        nameOriginY: 0,
        wrap: slot - 6,
        side: 0
      });
    }
    return placements;
  }

  paintMapDecor(w, panelTop, panelWidth, panelHeight) {
    const decor = this.add.graphics();
    const left = w / 2 - panelWidth / 2;

    // Little trees and ponds, so the panel reads as a drawn map of a city.
    const trees = [
      { x: left + 32, y: panelTop + 128 },
      { x: left + panelWidth - 34, y: panelTop + 226 },
      { x: left + 30, y: panelTop + panelHeight - 190 },
      { x: left + panelWidth - 30, y: panelTop + panelHeight - 258 }
    ];

    for (const tree of trees) {
      decor.fillStyle(COLORS.sandDark, 0.85);
      decor.fillRoundedRect(tree.x - 3, tree.y, 6, 16, 3);
      decor.fillStyle(COLORS.grassDark, 0.9);
      decor.fillCircle(tree.x, tree.y - 4, 13);
      decor.fillStyle(COLORS.grass, 0.95);
      decor.fillCircle(tree.x - 5, tree.y - 9, 9);
    }

    decor.fillStyle(COLORS.white, 0.55);
    decor.fillEllipse(left + panelWidth - 74, panelTop + 70, 48, 20);
    decor.fillEllipse(left + 70, panelTop + panelHeight - 104, 40, 16);

    this.root.add(decor);
  }

  paintRoute(stops) {
    const route = this.add.graphics();

    for (let index = 0; index < stops.length - 1; index++) {
      const from = stops[index];
      const to = stops[index + 1];
      const distance = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
      const dots = Math.max(2, Math.floor(distance / 22));

      for (let dot = 1; dot < dots; dot++) {
        const at = dot / dots;
        route.fillStyle(COLORS.sandDark, 0.95);
        route.fillCircle(
          Phaser.Math.Linear(from.x, to.x, at),
          Phaser.Math.Linear(from.y, to.y, at),
          4
        );
      }
    }

    this.root.add(route);
  }

  paintStage(stage, index, stop) {
    const done = this.progress.done.includes(stage.id);
    const unlocked = isUnlocked(this.progress, index);
    const fill = done ? COLORS.green : unlocked ? stage.color : COLORS.gray;

    const plate = this.add.graphics();
    plate.fillStyle(COLORS.white, 0.95);
    plate.fillCircle(stop.x, stop.y, stop.radius + 4);
    plate.fillStyle(fill, 1);
    plate.fillCircle(stop.x, stop.y, stop.radius);
    this.root.add(plate);

    const symbol = this.add.image(stop.x, stop.y, `icon-${unlocked ? stage.icon : 'lock'}`);
    symbol.setDisplaySize(stop.iconSize, stop.iconSize);
    symbol.setTint(COLORS.white);
    this.root.add(symbol);

    if (done) {
      // The medal of a solved neighborhood: it pops in when the map opens.
      const medal = this.add.container(
        stop.x + stop.radius * 0.72,
        stop.y - stop.radius * 0.72
      );

      const badgePlate = this.add.graphics();
      badgePlate.fillStyle(COLORS.white, 1);
      badgePlate.fillCircle(0, 0, 13);
      medal.add(badgePlate);

      const badge = this.add.image(0, 0, 'icon-star');
      badge.setDisplaySize(18, 18);
      badge.setTint(COLORS.orange);
      medal.add(badge);

      this.root.add(medal);
      medal.setScale(0);
      this.tweens.add({
        targets: medal,
        scaleX: 1,
        scaleY: 1,
        angle: 360,
        duration: 460,
        delay: index * 90,
        ease: 'Back.out'
      });

      // A neighborhood solved without a single wrong tap also takes a gold
      // medal, beside its star.
      if (this.progress.perfect.includes(stage.id)) {
        const gold = this.add.container(
          stop.x - stop.radius * 0.72,
          stop.y - stop.radius * 0.72
        );

        const goldPlate = this.add.graphics();
        goldPlate.fillStyle(0xf2b93b, 1);
        goldPlate.fillCircle(0, 0, 11);
        goldPlate.fillStyle(0xd99a1c, 1);
        goldPlate.fillTriangle(-6, 8, -1, 16, 4, 8);
        goldPlate.fillTriangle(-2, 8, 3, 15, 8, 8);
        gold.add(goldPlate);

        const goldStar = this.add.image(0, -1, 'icon-star');
        goldStar.setDisplaySize(12, 12);
        goldStar.setTint(0xfff6dc);
        gold.add(goldStar);

        this.root.add(gold);
        gold.setScale(0);
        this.tweens.add({
          targets: gold,
          scaleX: 1,
          scaleY: 1,
          duration: 420,
          delay: 260 + index * 90,
          ease: 'Back.out'
        });
      }

      // The member of the water team who solved this neighborhood stands
      // beside it, in their own colour, bobbing gently.
      const keeper = TEAM[stage.keeper];
      if (keeper) {
        const tall = stop.nameOriginY === 0.5;
        const height = tall ? 46 : 40;
        const width = (height * 20) / 26;
        const outer = stop.nameOriginX === 0 ? -1 : 1;
        const x = tall ? stop.x + outer * (stop.radius + 16) : stop.x;
        const y = tall ? stop.y + stop.radius + 10 : stop.y - stop.radius - 6;

        const figure = this.add.image(x, y, keeper.texture);
        figure.setDisplaySize(width, height);
        figure.setOrigin(0.5, 1);
        const tint = TINTS[stage.keeper];
        if (tint) figure.setTint(tint);
        this.root.add(figure);

        this.tweens.add({
          targets: figure,
          y: y - 4,
          duration: 1400 + index * 90,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut'
        });
      }
    }

    if (unlocked && !done) {
      const ring = this.add.graphics();
      ring.lineStyle(3, fill, 0.85);
      ring.strokeCircle(stop.x, stop.y, stop.radius + 4);
      this.root.add(ring);
      this.tweens.add({
        targets: ring,
        alpha: 0.15,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    const name = label(this, stage.name, {
      size: stop.nameSize,
      color: unlocked ? COLORS.deep : COLORS.gray,
      bold: true,
      wrap: stop.wrap,
      align: stop.nameOriginX === 0.5 ? 'center' : stop.nameOriginX === 0 ? 'left' : 'right'
    }).setOrigin(stop.nameOriginX, stop.nameOriginY);
    name.setPosition(stop.x + stop.nameX, stop.y + stop.nameY);
    this.root.add(name);

    const hit = Math.max(stop.radius + 14, 44);
    const zone = this.add.zone(stop.x, stop.y, hit * 2, hit * 2);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.openStage(index));
    this.root.add(zone);
  }

  paintFinale(stop, allDone) {
    const color = allDone ? COLORS.orange : COLORS.gray;

    // With every neighborhood solved the party card glows.
    if (allDone) {
      const glow = this.add.graphics();
      glow.fillStyle(COLORS.orange, 0.4);
      glow.fillCircle(stop.x, stop.y, stop.radius + 14);
      this.root.add(glow);
      this.tweens.add({
        targets: glow,
        alpha: 0.08,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    const plate = this.add.graphics();
    plate.fillStyle(COLORS.white, 0.95);
    plate.fillCircle(stop.x, stop.y, stop.radius + 4);
    plate.fillStyle(color, 1);
    plate.fillCircle(stop.x, stop.y, stop.radius);
    this.root.add(plate);

    // Every neighborhood solved without a wrong tap: the party card also takes
    // a golden team medal.
    if (allDone && isGoldenTeam(this.progress)) {
      const gold = this.add.container(
        stop.x - stop.radius * 0.82,
        stop.y - stop.radius * 0.82
      );

      const goldPlate = this.add.graphics();
      goldPlate.fillStyle(0xf2b93b, 1);
      goldPlate.fillCircle(0, 0, 15);
      goldPlate.fillStyle(0xd99a1c, 1);
      goldPlate.fillTriangle(-8, 11, -2, 22, 5, 11);
      goldPlate.fillTriangle(-2, 11, 4, 21, 11, 11);
      gold.add(goldPlate);

      const goldStar = this.add.image(0, -1, 'icon-star');
      goldStar.setDisplaySize(16, 16);
      goldStar.setTint(0xfff6dc);
      gold.add(goldStar);

      this.root.add(gold);
      gold.setScale(0);
      this.tweens.add({
        targets: gold,
        scaleX: 1,
        scaleY: 1,
        angle: 360,
        duration: 520,
        delay: 460,
        ease: 'Back.out'
      });
    }

    const symbol = this.add.image(stop.x, stop.y, `icon-${FINALE.icon}`);
    symbol.setDisplaySize(stop.iconSize, stop.iconSize);
    symbol.setTint(COLORS.white);
    this.root.add(symbol);

    if (!allDone) {
      const lock = this.add.image(
        stop.x + stop.radius * 0.72,
        stop.y + stop.radius * 0.72,
        'icon-lock'
      );
      lock.setDisplaySize(20, 20);
      lock.setTint(COLORS.deep);
      this.root.add(lock);
    }

    const name = label(this, FINALE.name, {
      size: stop.nameSize,
      color: allDone ? COLORS.deep : COLORS.gray,
      bold: true,
      wrap: stop.wrap,
      align: stop.nameOriginX === 0.5 ? 'center' : stop.nameOriginX === 0 ? 'left' : 'right'
    }).setOrigin(stop.nameOriginX, stop.nameOriginY);
    name.setPosition(stop.x + stop.nameX, stop.y + stop.nameY);
    this.root.add(name);

    const hit = Math.max(stop.radius + 14, 44);
    const zone = this.add.zone(stop.x, stop.y, hit * 2, hit * 2);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      if (allDone) {
        this.scene.start('Festival');
        return;
      }
      showToast(this, 'اول هر پنج محله را کامل کن.');
    });
    this.root.add(zone);
  }

  /// The celebration on the map: paper strips that keep falling over the panel
  /// while every neighborhood is solved.
  spawnConfetti(token, w, panelTop, panelWidth, panelHeight) {
    if (this.confettiToken !== token || !this.root) return;

    const left = w / 2 - panelWidth / 2;
    const colors = [
      COLORS.orange,
      COLORS.teal,
      COLORS.green,
      COLORS.white,
      COLORS.sky,
      COLORS.red
    ];

    for (let index = 0; index < 16; index++) {
      const strip = this.add.graphics();
      strip.fillStyle(colors[index % colors.length], 1);
      strip.fillRoundedRect(-4, -7, 8, 14, 2);

      const startX = left + 24 + Math.random() * (panelWidth - 48);
      strip.setPosition(startX, panelTop + 14 + Math.random() * 40);
      strip.setAngle(Math.random() * 180);
      this.root.add(strip);

      this.tweens.add({
        targets: strip,
        x: startX + Phaser.Math.Between(-34, 34),
        y: panelTop + panelHeight - 34,
        angle: Phaser.Math.Between(120, 480),
        alpha: 0,
        duration: Phaser.Math.Between(1900, 2900),
        delay: index * 90,
        ease: 'Sine.in',
        onComplete: () => strip.destroy()
      });
    }

    this.time.delayedCall(2800, () => {
      this.spawnConfetti(token, w, panelTop, panelWidth, panelHeight);
    });
  }

  confirmRestart() {
    confirmCard(this, 'همهٔ پیشرفت پاک شود و بازی از اول شروع شود؟', () => {
      this.progress = resetProgress();
      this.build();
      showToast(this, 'بازی از اول شروع شد.');
    });
  }
}
