// «راهنمای معلم»: how the game is used in a classroom, for the grown-up who
// brings it to the children.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { loadMatch } from '../game/match.js';
import { persianDate } from '../game/date.js';

const DESIGN_W = 380;
const DESIGN_H = 560;

const STEPS = [
  'گروه‌های دو یا سه نفره بسازید؛ هر گروه یک محله را بازی می‌کند.',
  'در هر محله از بچه‌ها بپرسید: کدام کار را می‌شود در خانه عوض کرد؟',
  'پایان کلاس کارنامهٔ آب من را نشان دهید و دربارهٔ قطره‌ها حرف بزنید.',
  'کار خانگی: هر دانش‌آموز یک عادت آب در خانه را اندازه بگیرد و فردا تعریف کند.'
];

export class TeacherScene extends Phaser.Scene {
  constructor() {
    super('Teacher');
  }

  init(data) {
    // The screen the teacher came from, which «بستن» goes back to.
    this.from = (data && data.from) || 'Map';
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));

    this.input.keyboard.on('keydown-ESC', () => this.close());
    this.input.keyboard.on('keydown-ENTER', () => this.close());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  close() {
    this.scene.start(this.from);
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xeefaf6, 0xe6f7f1, 0xdff4ee, 0xd7f0ea]));

    const bar = makeTopBar(this, {
      title: 'راهنمای معلم',
      drops: 0,
      onBack: () => this.close()
    });
    // The teacher's card has no drops to count, so the counter stays hidden.
    bar.pill.setVisible(false);
    this.root.add(bar);

    // One card at a fixed design size, scaled to fit whatever screen it is on.
    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;

    const logo = this.add.image(0, top + 18 + 24, 'logo-water');
    logo.setDisplaySize(48, 48);
    card.add(logo);

    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: 12,
      color: COLORS.deep,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    company.setPosition(0, logo.y + 24 + 6);
    card.add(company);

    const site = label(this, 'khrw.ir', {
      size: 11,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    site.setPosition(0, company.y + company.height + 1);
    card.add(site);

    const title = label(this, 'چطور در کلاس به کار می‌آید؟', {
      size: 16,
      color: COLORS.teal,
      bold: true,
      wrap: DESIGN_W - 50
    }).setOrigin(0.5, 0);
    title.setPosition(0, site.y + site.height + 12);
    card.add(title);

    // the suggested time, with a clock beside it
    const timeY = title.y + title.height + 12;
    const time = label(this, '۲۰ دقیقه', {
      size: 19,
      color: COLORS.deep,
      bold: true
    }).setOrigin(0.5, 0.5);
    time.setPosition(14, timeY + 12);
    card.add(time);

    const clock = this.add.image(time.x + time.width / 2 + 18, timeY + 12, 'icon-clock');
    clock.setDisplaySize(22, 22);
    clock.setTint(COLORS.teal);
    card.add(clock);

    // --- the four numbered steps ---
    let stepY = timeY + 34;

    STEPS.forEach((step, index) => {
      const text = label(this, step, {
        size: 13,
        color: COLORS.ink,
        align: 'right',
        wrap: DESIGN_W - 108
      }).setOrigin(1, 0);
      text.setPosition(DESIGN_W / 2 - 52, stepY);
      card.add(text);

      const number = this.add.graphics();
      number.fillStyle(COLORS.teal, 1);
      number.fillCircle(DESIGN_W / 2 - 28, stepY + 9, 13);
      card.add(number);

      const digit = label(this, String(index + 1).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]), {
        size: 13,
        color: COLORS.white,
        bold: true
      }).setOrigin(0.5);
      digit.setPosition(DESIGN_W / 2 - 28, stepY + 9);
      card.add(digit);

      stepY += Math.max(text.height, 26) + 12;
    });

    // --- the class quiz, the class table and the two ways out ---
    const buttonWidth = (DESIGN_W - 70) / 2;

    const quiz = makeButton(this, {
      width: DESIGN_W - 100,
      height: 42,
      radius: 21,
      text: 'مسابقهٔ کلاسی',
      bg: COLORS.green,
      size: 14,
      onTap: () => this.scene.start('Quiz', { from: this.from })
    });
    quiz.setPosition(0, -104);
    card.add(quiz);

    const table = makeButton(this, {
      width: DESIGN_W - 100,
      height: 42,
      radius: 21,
      text: 'جدول امتیاز کلاس',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 14,
      onTap: () => this.scene.start('Leaderboard', { from: this.from })
    });
    table.setPosition(0, -56);
    card.add(table);

    const toMap = makeButton(this, {
      width: buttonWidth,
      height: 42,
      radius: 21,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 14,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition((buttonWidth + 10) / 2, -8);
    card.add(toMap);

    const close = makeButton(this, {
      width: buttonWidth,
      height: 42,
      radius: 21,
      text: 'بستن',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 14,
      onTap: () => this.close()
    });
    close.setPosition(-(buttonWidth + 10) / 2, -8);
    card.add(close);

    // --- how the last class match ended, under the buttons ---
    const lastMatch = loadMatch();
    if (lastMatch) {
      const scores = lastMatch.teams
        .map((team) => `${team.name} ${toPersian(team.drops)}`)
        .join(' – ');
      const when = persianDate(lastMatch.date);

      const result = label(
        this,
        when ? `آخرین مسابقه (${when}): ${scores}` : `آخرین مسابقه: ${scores}`,
        {
          size: 10,
          color: COLORS.muted,
          bold: true,
          wrap: DESIGN_W - 100
        }
      ).setOrigin(0.5, 0);
      result.setPosition(0, 22);
      card.add(result);
    }

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-DESIGN_W / 2 + 16, DESIGN_H / 2 - 14);
    card.add(signature);
  }
}
