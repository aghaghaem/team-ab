// The neighborhood route across Mashhad and its final celebration.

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
import { paintGlass } from '../ui/world.js';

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

    this.root.add(paintSky(this));

    // Every rebuild gets its own token, so a celebration from the screen
    // before cannot fall onto the new one.
    this.confettiToken = (this.confettiToken ?? 0) + 1;

    const bar = makeTopBar(this, {
      title: 'نقشهٔ محله‌ها',
      drops: this.progress.drops,
      onBack: () => this.scene.start('Home')
    });
    this.root.add(bar);

    const panelTop = 67;
    const panelHeight = h - panelTop - 14;
    const panelWidth = Math.min(w - 26, 1080);
    this.root.add(paintGlass(this, (w - panelWidth) / 2, panelTop, panelWidth, panelHeight, 28, 0.31));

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

  placeStops(w, panelTop, panelWidth, panelHeight) {
    const total = STAGES.length + 1;
    const left = (w - panelWidth) / 2;
    const compact = panelHeight < 540;

    if (panelWidth >= 650 || compact && panelWidth >= 500) {
      const rowWidth = panelWidth * 0.85;
      const firstX = (w - rowWidth) / 2;
      const columns = 4;
      const slot = rowWidth / columns;
      const radius = Math.max(19, Math.min(37, panelHeight * 0.086));
      const usableHeight = panelHeight - 80;

      return Array.from({ length: total }, (_, index) => {
        const second = index >= columns;
        const column = second ? columns * 2 - index - 1 : index;
        return {
          x: firstX + (column + 0.5) * slot,
          y: panelTop + usableHeight * (second ? 0.68 : 0.28),
          radius,
          iconSize: radius * 0.85,
          nameSize: compact ? 12 : 15,
          nameX: 0,
          nameY: radius + 12,
          nameOriginX: 0.5,
          nameOriginY: 0,
          wrap: slot - 18,
          side: 0
        };
      });
    }

    const top = panelTop + (compact ? 27 : 42);
    const available = Math.max(74, panelTop + panelHeight - 110 - top);
    const step = available / (total - 1);
    const radius = Math.max(14, Math.min(30, step * 0.36));
    const spread = Math.min(panelWidth * 0.15, 58);

    return Array.from({ length: total }, (_, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      return {
        x: left + panelWidth / 2 + side * spread,
        y: top + step * index,
        radius,
        iconSize: radius * 0.88,
        nameSize: compact ? 11 : 13,
        nameX: side * (radius + 14),
        nameY: 0,
        nameOriginX: side < 0 ? 1 : 0,
        nameOriginY: 0.5,
        wrap: Math.max(48, panelWidth / 2 - spread - radius - 19),
        side
      };
    });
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
        route.fillStyle(COLORS.sand, 0.89);
        route.fillCircle(
          Phaser.Math.Linear(from.x, to.x, at),
          Phaser.Math.Linear(from.y, to.y, at),
          3.5
        );
      }
    }

    this.root.add(route);
  }

  paintStage(stage, index, stop) {
    const done = this.progress.done.includes(stage.id);
    const unlocked = isUnlocked(this.progress, index);
    const fill = done ? COLORS.green : unlocked ? COLORS.tealDark : COLORS.deep;

    const plate = this.add.graphics();
    plate.fillStyle(0x071920, 0.58);
    plate.fillCircle(stop.x, stop.y + 5, stop.radius + 4);
    plate.fillStyle(fill, 0.98);
    plate.fillCircle(stop.x, stop.y, stop.radius);
    plate.lineStyle(unlocked ? 2 : 1, unlocked ? COLORS.sand : COLORS.gray, 0.95);
    plate.strokeCircle(stop.x, stop.y, stop.radius);
    if (unlocked && !done) {
      plate.lineStyle(2, COLORS.sky, 0.62);
      plate.strokeCircle(stop.x, stop.y, stop.radius + 5);
    }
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
        const x = tall ? stop.x - stop.side * (stop.radius + 16) : stop.x;
        const y = tall ? stop.y + stop.radius + 10 : stop.y - stop.radius - 6;

        const figure = this.add.image(x, y, keeper.texture);
        figure.setDisplaySize(width, height);
        figure.setOrigin(0.5, 1);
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
      ring.lineStyle(2, COLORS.sky, 0.87);
      ring.strokeCircle(stop.x, stop.y, stop.radius + 8);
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

    this.paintStopLabel(stage.name, stop, unlocked);

    const hit = stop.radius + 10;
    const zone = this.add.zone(stop.x, stop.y, hit * 2, hit * 2);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.openStage(index));
    this.root.add(zone);
  }

  paintFinale(stop, allDone) {
    const color = allDone ? COLORS.orange : COLORS.deep;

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

    this.paintStopLabel(FINALE.name, stop, allDone);

    const hit = stop.radius + 10;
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

  paintStopLabel(text, stop, unlocked) {
    const name = label(this, text, {
      size: stop.nameSize,
      color: unlocked ? COLORS.paper : 0xc3d6d5,
      bold: unlocked,
      wrap: stop.wrap,
      lineSpacing: 0
    }).setOrigin(stop.nameOriginX, stop.nameOriginY);
    name.setPosition(stop.x + stop.nameX, stop.y + stop.nameY);

    const left = name.x - name.width * stop.nameOriginX - 6;
    const top = name.y - name.height * stop.nameOriginY - 2;
    this.root.add(paintGlass(this, left, top, name.width + 12, name.height + 4, 10, 0.93));
    this.root.add(name);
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
