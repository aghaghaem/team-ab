// «چالش امروز»: one short task for the day, a cream card with the subject,
// a question and its choices, and a small celebration once it is answered.

import {
  COLORS,
  autoReadMission,
  label,
  listenButton,
  makeTopBar,
  makeButton,
  missionText,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { DROPS_PER_TASK } from '../game/stages.js';
import { loadProgress, saveProgress } from '../game/state.js';
import { todayChallenge, isChallengeDone, markChallengeDone } from '../game/challenge.js';
import { haptic } from '../game/feedback.js';

const CREAM = 0xfff7e2;

export class ChallengeScene extends Phaser.Scene {
  constructor() {
    super('Challenge');
  }

  init() {
    this.progress = loadProgress();
    this.challenge = todayChallenge();
    this.finished = isChallengeDone();
    this.hint = '';
    this.busy = false;
  }

  create() {
    this.build();
    autoReadMission(this);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));

    // Escape and Enter go back; the number keys pick a choice.
    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-ENTER', () => this.leave());
    this.input.keyboard.on('keydown-ONE', () => this.pick(0));
    this.input.keyboard.on('keydown-TWO', () => this.pick(1));
    this.input.keyboard.on('keydown-THREE', () => this.pick(2));
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    this.scene.start('Home');
  }

  pick(index) {
    const option = this.challenge.options[index];
    if (option) this.answer(option, null);
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;
    const compact = h < 580;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.hintText = null;
    this.pill = null;

    this.root.add(paintSky(this, [0xf7fdfd, 0xf1fbfc, 0xeaf7fa, 0xe2f2f7]));

    const bar = makeTopBar(this, {
      title: 'چالش هفت‌روزه',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the cream card of the day ---
    const cardWidth = Math.min(w - 28, 520);
    const cardTop = compact ? 65 : 82;
    const cardHeight = Math.min(640, h - 16 - cardTop);
    const cardX = w / 2;

    const card = this.add.container(cardX, cardTop);
    card.add(panel(this, cardWidth, cardHeight, 26, CREAM, 1).setPosition(0, cardHeight / 2));
    this.root.add(card);

    const iconRadius = Math.min(compact ? 21 : 42, cardWidth * 0.11);
    const iconY = (compact ? 8 : 26) + iconRadius;

    const circle = this.add.graphics();
    circle.fillStyle(this.finished ? COLORS.green : COLORS.mist, 1);
    circle.fillCircle(0, iconY, iconRadius);
    card.add(circle);

    const icon = this.add.image(0, iconY, `icon-${this.finished ? 'check' : this.challenge.icon}`);
    icon.setDisplaySize(iconRadius * 1.1, iconRadius * 1.1);
    icon.setTint(this.finished ? COLORS.white : COLORS.teal);
    card.add(icon);

    // The week of habits sits at the bottom of the card, in both states.
    const habits = makeButton(this, {
      width: Math.min(cardWidth - 56, 260),
      height: compact ? 34 : 40,
      radius: 20,
      text: 'عادت‌های هفته',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 15,
      onTap: () => this.scene.start('Habits')
    });
    habits.setPosition(0, cardHeight - (compact ? 22 : 28));
    card.add(habits);

    if (this.finished) {
      this.paintCelebration(card, cardWidth, cardHeight, iconY + iconRadius);
      return;
    }

    const questionTop = iconY + iconRadius + (compact ? 9 : 18);
    const question = missionText(this, this.challenge.question, {
      size: Math.min(compact ? 15 : 19, cardWidth * 0.05),
      wrap: cardWidth - 44
    });
    question.setPosition(cardWidth / 2 - 22, questionTop);
    card.add(question);
    this.mission = question;

    // The question in words, and now also in the device's own voice.
    card.add(
      listenButton(this, () => this.mission.play(), -cardWidth / 2 + 26, 26, 16)
    );

    const hintTop = questionTop + question.height + (compact ? 3 : 10);
    const hintText = label(this, this.hint, {
      size: 13,
      color: COLORS.red,
      align: 'right',
      wrap: cardWidth - 44
    }).setOrigin(1, 0);
    hintText.setPosition(cardWidth / 2 - 22, hintTop);
    card.add(hintText);
    this.hintText = hintText;

    // --- the choices, one under the other ---
    const optionTop = hintTop + (compact ? 24 : 34);
    const optionHeight = compact ? 36 : 56;
    const gap = compact ? 7 : 12;

    this.challenge.options.forEach((option, index) => {
      const y = optionTop + optionHeight / 2 + index * (optionHeight + gap);
      const button = makeButton(this, {
        width: cardWidth - 44,
        height: optionHeight,
        radius: 20,
        text: option.text,
        bg: COLORS.teal,
        size: Math.min(17, cardWidth * 0.045),
        onTap: () => this.answer(option, card)
      });
      button.setPosition(0, y);
      card.add(button);
    });
  }

  paintCelebration(card, cardWidth, cardHeight, below) {
    const title = label(this, 'چالش امروز انجام شد', {
      size: Math.min(22, cardWidth * 0.055),
      color: COLORS.green,
      bold: true,
      wrap: cardWidth - 48
    }).setOrigin(0.5, 0);
    title.setPosition(0, below + 4);
    card.add(title);

    const reward = label(this, `+${toPersian(DROPS_PER_TASK)} قطره`, {
      size: 18,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    reward.setPosition(0, title.y + title.height + 8);
    card.add(reward);

    const note = label(this, 'بهترین کار برای امروز همین بود؛ فردا یک چالش تازه می‌آید.', {
      size: 13,
      color: COLORS.muted,
      wrap: cardWidth - 56
    }).setOrigin(0.5, 0);
    note.setPosition(0, reward.y + reward.height + 16);
    card.add(note);

    const toMap = makeButton(this, {
      width: cardWidth - 56,
      height: 54,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 19,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition(0, cardHeight - 84);
    card.add(toMap);
  }

  answer(option, card) {
    if (this.finished || this.busy || !option) return;

    if (!option.correct) {
      this.hint = this.challenge.hint;
      haptic('wrong');
      this.showHint();

      if (card) {
        this.tweens.add({
          targets: card,
          x: card.x + 6,
          duration: 60,
          yoyo: true,
          repeat: 2
        });
      }
      return;
    }

    this.correct();
  }

  correct() {
    this.busy = true;
    this.hint = '';
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);
    markChallengeDone();
    haptic('drop');

    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(760, () => {
      this.busy = false;
      this.finished = true;
      this.build();
    });
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  // The droplet flies from the card to the drops counter at the top.
  popDrops() {
    const { width: w } = this.scale.gameSize;
    const from = { x: w / 2, y: 150 };

    const flying = this.add.image(from.x, from.y, 'icon-droplet');
    flying.setDisplaySize(28, 32);
    flying.setTint(COLORS.teal);
    flying.setDepth(4000);
    this.tweens.add({
      targets: flying,
      x: 56,
      y: 34,
      scaleX: 0.5,
      scaleY: 0.5,
      alpha: 0.2,
      duration: 700,
      ease: 'Cubic.in',
      onComplete: () => flying.destroy()
    });

    const gained = label(this, `+${toPersian(DROPS_PER_TASK)}`, {
      size: 28,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5);
    gained.setPosition(from.x, from.y - 30);
    gained.setDepth(4000);
    this.tweens.add({
      targets: gained,
      y: gained.y - 40,
      alpha: 0,
      duration: 1000,
      ease: 'Cubic.out',
      onComplete: () => gained.destroy()
    });
  }
}
