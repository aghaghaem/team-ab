// «پایان»: the closing screen of the project, which shows everything that was
// built — the neighborhoods, the team and the small helpers around the game.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { STAGES } from '../game/stages.js';
import { loadProgress } from '../game/state.js';
import { startPartyMusic, stopPartyMusic } from '../audio.js';

const DESIGN_W = 380;
const DESIGN_H = 600;

const BUILT = [
  'نقشهٔ کارتونی محله‌ها و شش مرحلهٔ روی آن',
  'تیم آب با پنج کارت و معرفی صوتی فارسی',
  'چالش امروز و جدول عادت‌های هفته',
  'دفتر آب من برای نوشتن عادت‌های خانه',
  'کارنامهٔ آب من با ذخیرهٔ تصویر',
  'جشن محله و نشان‌های هر محله',
  'راهنمای معلم و راهنمای صوتی مأموریت‌ها',
  'صدا، موسیقی و صدای محیطی هر محله'
];

export class FinishScene extends Phaser.Scene {
  constructor() {
    super('Finish');
  }

  init() {
    this.progress = loadProgress();
  }

  create() {
    this.build();
    startPartyMusic();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopPartyMusic();
    });

    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-ENTER', () => this.leave());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    this.scene.start('Home');
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf4fbff, 0xedf8ff, 0xe6f4fd, 0xdff0fa]));

    const bar = makeTopBar(this, {
      title: 'پایان',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;

    const logo = this.add.image(0, top + 14 + 22, 'logo-water');
    logo.setDisplaySize(44, 44);
    card.add(logo);

    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: 11,
      color: COLORS.deep,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    company.setPosition(0, logo.y + 22 + 6);
    card.add(company);

    const site = label(this, 'khrw.ir', {
      size: 10,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    site.setPosition(0, company.y + company.height + 1);
    card.add(site);

    const title = label(this, 'تیم آب', {
      size: 20,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(0, site.y + site.height + 10);
    card.add(title);

    const subtitle = label(this, 'آنچه ساخته شد', {
      size: 12,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    subtitle.setPosition(0, title.y + title.height + 2);
    card.add(subtitle);

    // --- the list of everything the game holds ---
    let rowY = subtitle.y + subtitle.height + 14;

    for (const item of BUILT) {
      const text = label(this, item, {
        size: 11,
        color: COLORS.ink,
        align: 'right',
        wrap: DESIGN_W - 110
      }).setOrigin(1, 0);
      text.setPosition(DESIGN_W / 2 - 46, rowY);
      card.add(text);

      const badge = this.add.graphics();
      badge.fillStyle(COLORS.green, 1);
      badge.fillCircle(DESIGN_W / 2 - 26, rowY + 7, 9);
      card.add(badge);

      const check = this.add.image(DESIGN_W / 2 - 26, rowY + 7, 'icon-check');
      check.setDisplaySize(12, 12);
      check.setTint(COLORS.white);
      card.add(check);

      rowY += Math.max(text.height, 18) + 9;
    }

    // --- what the child has done so far ---
    const solved = STAGES.filter((stage) => this.progress.done.includes(stage.id)).length;
    const summary = label(
      this,
      `${toPersian(solved)} از ${toPersian(STAGES.length)} محله · ${toPersian(
        this.progress.drops
      )} قطره · ${toPersian(this.progress.perfect.length)} محله بی‌اشتباه`,
      { size: 11, color: COLORS.deep, bold: true, wrap: DESIGN_W - 50 }
    ).setOrigin(0.5, 0);
    summary.setPosition(0, rowY + 6);
    card.add(summary);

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

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-DESIGN_W / 2 + 16, DESIGN_H / 2 - 14);
    card.add(signature);
  }
}
