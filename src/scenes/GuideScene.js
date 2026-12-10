// «راهنمای محله‌ها»: a simple map-like list of the six neighborhoods, each
// with its own mark and one short line of what is done there.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel
} from '../ui/ui.js';
import { STAGES } from '../game/stages.js';

const DESIGN_W = 380;
const DESIGN_H = 640;

export class GuideScene extends Phaser.Scene {
  constructor() {
    super('Guide');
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
    this.scene.start('Map');
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'راهنمای محله‌ها',
      drops: 0,
      onBack: () => this.leave()
    });
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;

    const title = label(this, 'شش محله، شش کار', {
      size: 14,
      color: COLORS.muted,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(0, top + 20);
    card.add(title);

    let rowY = title.y + title.height + 12;

    STAGES.forEach((stage) => {
      const name = label(this, stage.name, {
        size: 12.5,
        color: COLORS.deep,
        bold: true,
        align: 'right',
        wrap: DESIGN_W - 120
      }).setOrigin(1, 0);
      name.setPosition(DESIGN_W / 2 - 58, rowY);
      card.add(name);

      const task = label(this, stage.task, {
        size: 10.5,
        color: COLORS.muted,
        align: 'right',
        wrap: DESIGN_W - 120
      }).setOrigin(1, 0);
      task.setPosition(DESIGN_W / 2 - 58, name.y + name.height + 1);
      card.add(task);

      const mark = this.add.graphics();
      mark.fillStyle(stage.color, 1);
      mark.fillCircle(DESIGN_W / 2 - 32, rowY + 15, 15);
      card.add(mark);

      const icon = this.add.image(DESIGN_W / 2 - 32, rowY + 15, `icon-${stage.icon}`);
      icon.setDisplaySize(16, 16);
      icon.setTint(COLORS.white);
      card.add(icon);

      const line = this.add.graphics();
      line.lineStyle(1, COLORS.mist, 1);
      line.beginPath();
      line.moveTo(-DESIGN_W / 2 + 26, task.y + task.height + 6);
      line.lineTo(DESIGN_W / 2 - 26, task.y + task.height + 6);
      line.strokePath();
      card.add(line);

      rowY = task.y + task.height + 12;
    });

    const toMap = makeButton(this, {
      width: DESIGN_W - 100,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 16,
      onTap: () => this.leave()
    });
    toMap.setPosition(0, DESIGN_H / 2 - 42);
    card.add(toMap);
  }
}
