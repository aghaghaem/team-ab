// «عادت‌های هفته»: seven days, one water habit each, ticked off as the days
// go by. The list is read from the same daily challenges.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { weekDays } from '../game/challenge.js';

const DESIGN_W = 380;
const DESIGN_H = 600;

export class HabitsScene extends Phaser.Scene {
  constructor() {
    super('Habits');
  }

  init() {
    this.days = weekDays();
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));

    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-ENTER', () => this.leave());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    this.scene.start('Challenge');
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'عادت‌های هفته',
      drops: 0,
      onBack: () => this.leave()
    });
    bar.pill.setVisible(false);
    this.root.add(bar);

    // One card at a fixed design size, scaled to fit whatever screen it is on.
    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;
    const doneCount = this.days.filter((day) => day.done).length;
    // Every day of the week ticked: the badge of the whole week is drawn over
    // the card, and the list below makes room for it.
    const complete = this.days.length > 0 && doneCount === this.days.length;

    if (complete) this.paintBadge(card, 0, top + 34);

    const title = label(this, 'یک عادت برای هر روز', {
      size: 15,
      color: COLORS.muted,
      bold: true,
      wrap: DESIGN_W - 50
    }).setOrigin(0.5, 0);
    title.setPosition(0, complete ? top + 94 : top + 22);
    card.add(title);

    const counter = label(
      this,
      `${toPersian(doneCount)} از ${toPersian(this.days.length)} روز`,
      { size: 21, color: COLORS.teal, bold: true }
    ).setOrigin(0.5, 0);
    counter.setPosition(0, title.y + title.height + 8);
    card.add(counter);

    // --- the seven days, one under the other ---
    let rowY = counter.y + counter.height + 16;

    this.days.forEach((day) => {
      const text = label(this, day.habit, {
        size: 12,
        color: day.done ? COLORS.deep : day.ahead ? COLORS.gray : COLORS.muted,
        bold: day.today,
        align: 'right',
        wrap: DESIGN_W - 116
      }).setOrigin(1, 0);
      text.setPosition(DESIGN_W / 2 - 56, rowY);
      card.add(text);

      const centreY = rowY + 10;

      const marker = this.add.graphics();
      marker.fillStyle(day.done ? COLORS.green : day.today ? COLORS.teal : COLORS.gray, day.ahead ? 0.5 : 1);
      marker.fillCircle(DESIGN_W / 2 - 32, centreY, 13);
      card.add(marker);

      if (day.done) {
        const check = this.add.image(DESIGN_W / 2 - 32, centreY, 'icon-check');
        check.setDisplaySize(15, 15);
        check.setTint(COLORS.white);
        card.add(check);
      } else {
        const number = label(this, toPersian(day.index + 1), {
          size: 13,
          color: COLORS.white,
          bold: true
        }).setOrigin(0.5);
        number.setPosition(DESIGN_W / 2 - 32, centreY);
        card.add(number);
      }

      rowY += Math.max(text.height, 22) + 16;
    });

    const notebook = makeButton(this, {
      width: DESIGN_W - 100,
      height: 44,
      radius: 22,
      text: 'دفتر آب من',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 15,
      onTap: () => this.scene.start('Notebook')
    });
    notebook.setPosition(0, DESIGN_H / 2 - 96);
    card.add(notebook);

    const toMap = makeButton(this, {
      width: DESIGN_W - 100,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 16,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition(0, DESIGN_H / 2 - 42);
    card.add(toMap);
  }

  // The golden badge of a full week: it lands on the card with a small shimmer
  // and the message under it says the week is complete.
  paintBadge(card, x, y) {
    const gold = 0xf2b93b;
    const goldDark = 0xd8a12a;

    const badge = this.add.container(x, y);
    card.add(badge);

    const shape = this.add.graphics();
    shape.fillStyle(goldDark, 1);
    shape.fillTriangle(-15, 8, -3, 8, -10, 28);
    shape.fillTriangle(15, 8, 3, 8, 10, 28);
    shape.fillCircle(0, 0, 21);
    shape.fillStyle(gold, 1);
    shape.fillCircle(0, -1, 17);
    badge.add(shape);

    const star = this.add.image(0, -1, 'icon-star');
    star.setDisplaySize(17, 17);
    star.setTint(COLORS.white);
    badge.add(star);

    // A thin ring that runs out of the badge while it settles in.
    const shine = this.add.graphics();
    shine.lineStyle(3, gold, 0.9);
    shine.strokeCircle(0, -1, 17);
    badge.add(shine);
    this.tweens.add({
      targets: shine,
      scaleX: 1.9,
      scaleY: 1.9,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.out'
    });

    badge.setScale(0.2);
    badge.setAngle(-16);
    this.tweens.add({
      targets: badge,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      duration: 640,
      ease: 'Back.out'
    });

    const message = label(this, 'هفت روز کامل!', {
      size: 16,
      color: goldDark,
      bold: true
    }).setOrigin(0.5, 0);
    message.setPosition(0, y + 30);
    message.setAlpha(0);
    card.add(message);
    this.tweens.add({
      targets: message,
      alpha: 1,
      duration: 420,
      delay: 280
    });
  }
}
