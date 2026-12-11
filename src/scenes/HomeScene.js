// The home screen: the company's mark, the game's name, Mir'ab and the three
// ways in — continue, the team, today's challenge.

import { COLORS, label, makeButton, paintSky, showToast } from '../ui/ui.js';
import { isChallengeDone } from '../game/challenge.js';
import { attachAudio, soundOn, setSoundOn } from '../audio.js';
import { autoReadOn, setAutoRead } from '../speech.js';
import { nightOn, setNight } from '../night.js';
import { loadProgress } from '../game/state.js';
import { paintGlass } from '../ui/world.js';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('Home');
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));

    // A keyboard plays the way a tap does on a start screen.
    this.input.keyboard.on('keydown-ENTER', () => this.openMap());
    this.input.keyboard.on('keydown-SPACE', () => this.openMap());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  openMap() {
    this.scene.start('Map');
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;
    const wide = w >= 740 && w / h >= 1.12;
    const compact = h < 580;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.root.add(paintSky(this));

    const center = wide ? w * 0.735 : w / 2;
    const panelWidth = wide ? Math.min(460, w * 0.43) : Math.min(w - 28, 430);
    const buttonWidth = panelWidth - (compact ? 26 : 40);
    const gap = compact ? 8 : 11;
    const shareHeight = compact ? 36 : 42;
    const primaryHeight = compact ? 50 : 60;
    const secondaryHeight = compact ? 44 : 52;
    const shareY = wide ? Math.min(h - 30, h / 2 + (compact ? 116 : 180)) : h - 58;
    const secondaryY = shareY - shareHeight / 2 - gap - secondaryHeight / 2;
    const primaryY = secondaryY - secondaryHeight / 2 - gap - primaryHeight / 2;
    const brandY = wide ? primaryY - (compact ? 114 : 162) : compact ? 78 : 97;
    const titleY = brandY + (compact ? 40 : 61);
    const subtitleY = titleY + (compact ? 35 : 52);
    const panelTop = wide ? brandY - 24 : primaryY - primaryHeight / 2 - 13;
    const panelBottom = shareY + shareHeight / 2 + 12;

    const heroTop = wide ? 76 : subtitleY + 27;
    const heroBottom = wide ? h - 58 : panelTop - 16;
    const heroHeight = Math.min(wide ? 440 : 300, heroBottom - heroTop, w * (wide ? 0.34 : 0.64));
    if (heroHeight >= 72) {
      this.paintPortrait(wide ? w * 0.264 : w / 2, (heroTop + heroBottom) / 2, heroHeight);
    }

    this.root.add(paintGlass(this, center - panelWidth / 2, panelTop, panelWidth, panelBottom - panelTop, 27, 0.94));

    const logo = this.add.image(center + 105, brandY, 'logo-water').setDisplaySize(30, 30);
    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: compact ? 12 : 14,
      color: COLORS.paper
    }).setOrigin(0.5).setPosition(center - 12, brandY);
    const title = label(this, 'تیم آب', {
      size: compact ? 40 : 70,
      color: COLORS.paper,
      bold: true
    }).setOrigin(0.5).setPosition(center, titleY);
    const subtitle = label(this, 'مأموریت محله‌های مشهد', {
      size: compact ? 15 : 21,
      color: COLORS.sky,
      bold: true
    }).setOrigin(0.5).setPosition(center, subtitleY);
    this.root.add([logo, company, title, subtitle]);

    const progress = loadProgress();
    const primary = makeButton(this, {
      width: buttonWidth,
      height: primaryHeight,
      text: progress.drops || progress.done.length ? 'ادامهٔ مأموریت' : 'شروع مأموریت',
      icon: 'droplet',
      bg: COLORS.sky,
      fg: COLORS.deep,
      size: compact ? 19 : 23,
      onTap: () => this.openMap()
    });
    primary.setPosition(center, primaryY);
    this.root.add(primary);

    const half = (buttonWidth - 12) / 2;
    const team = makeButton(this, {
      width: half,
      height: secondaryHeight,
      text: 'تیم من',
      bg: COLORS.deep,
      fg: COLORS.paper,
      size: compact ? 16 : 18,
      onTap: () => this.scene.start('Team')
    });
    team.setPosition(center + half / 2 + 6, secondaryY);
    this.root.add(team);

    // Today's challenge says on its own button whether it is already done.
    const challengeDone = isChallengeDone();
    const challenge = makeButton(this, {
      width: half,
      height: secondaryHeight,
      text: challengeDone ? 'چالش امروز ✓' : 'چالش هفت‌روزه',
      bg: challengeDone ? COLORS.green : COLORS.deep,
      size: challengeDone ? (compact ? 13 : 15) : compact ? 16 : 18,
      onTap: () => this.scene.start('Challenge')
    });
    challenge.setPosition(center - half / 2 - 6, secondaryY);
    this.root.add(challenge);

    // The small way to pass the game on to a friend.
    const share = makeButton(this, {
      width: Math.min(buttonWidth * 0.62, 220),
      height: shareHeight,
      radius: shareHeight / 2,
      text: 'به دوستانت بگو',
      bg: COLORS.deep,
      fg: COLORS.paper,
      size: 14,
      onTap: () => this.shareGame()
    });
    share.setPosition(center, shareY);
    this.root.add(share);

    const signature = label(this, 'GH.MORADI', { size: 11, color: COLORS.sand }).setOrigin(0, 1);
    signature.setPosition(18, h - 10);
    this.root.add(signature);

    this.paintSoundButton();
    this.paintAutoReadButton();
    this.paintFinishButton(w);
    this.paintNightButton(w);
  }

  paintPortrait(x, y, height) {
    const width = height * (20 / 26);
    const frame = this.add.container(x, y);
    frame.add(paintGlass(this, -width / 2 - 9, -height / 2 - 9, width + 18, height + 18, 30, 0.91));
    const hero = this.add.image(0, 0, 'char-mirab').setDisplaySize(width, height);
    frame.add(hero);
    this.root.add(frame);

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.tweens.add({ targets: frame, y: y - 5, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  // The moon: the whole game takes dark, calm colours, and the choice stays
  // on the device for every screen and every stage.
  paintNightButton(w) {
    const button = this.add.container(w - 100, 42);
    const on = nightOn();

    const face = this.add.graphics();
    face.fillStyle(on ? COLORS.deep : COLORS.white, 0.95);
    face.fillCircle(0, 0, 21);
    button.add(face);

    const icon = this.add.image(0, 0, 'icon-moon');
    icon.setDisplaySize(22, 22);
    icon.setTint(on ? COLORS.white : COLORS.teal);
    button.add(icon);

    button.setSize(52, 52).setInteractive({ useHandCursor: true });
    button.on('pointerup', () => {
      const next = !nightOn();
      setNight(next);

      face.clear();
      face.fillStyle(next ? COLORS.deep : COLORS.white, 0.95);
      face.fillCircle(0, 0, 21);
      icon.setTint(next ? COLORS.white : COLORS.teal);
      this.tweens.add({ targets: icon, scaleX: 1.2, scaleY: 1.2, duration: 120, yoyo: true });

      showToast(this, next ? 'حالت شب روشن شد' : 'حالت روز برگشت');
    });

    this.root.add(button);
  }

  // The flag in the top bar opens the closing screen, with what was built.
  paintFinishButton(w) {
    const button = this.add.container(w - 44, 42);

    const face = this.add.graphics();
    face.fillStyle(COLORS.white, 0.95);
    face.fillCircle(0, 0, 21);
    button.add(face);

    const icon = this.add.image(0, 0, 'icon-flag');
    icon.setDisplaySize(22, 22);
    icon.setTint(COLORS.teal);
    button.add(icon);

    button.setSize(52, 52).setInteractive({ useHandCursor: true });
    button.on('pointerup', () => this.scene.start('Finish'));

    this.root.add(button);
  }

  // The book beside the speaker: the mission is read out by itself when a
  // screen opens, and the choice is remembered on the device.
  paintAutoReadButton() {
    const button = this.add.container(100, 42);
    const on = autoReadOn();

    const face = this.add.graphics();
    face.fillStyle(on ? COLORS.teal : COLORS.white, 0.95);
    face.fillCircle(0, 0, 21);
    button.add(face);

    const icon = this.add.image(0, 0, 'icon-book-open');
    icon.setDisplaySize(22, 22);
    icon.setTint(on ? COLORS.white : COLORS.muted);
    button.add(icon);

    button.setSize(52, 52).setInteractive({ useHandCursor: true });
    button.on('pointerup', () => {
      const next = !autoReadOn();
      setAutoRead(next);

      face.clear();
      face.fillStyle(next ? COLORS.teal : COLORS.white, 0.95);
      face.fillCircle(0, 0, 21);
      icon.setTint(next ? COLORS.white : COLORS.muted);
      this.tweens.add({ targets: icon, scaleX: 1.2, scaleY: 1.2, duration: 120, yoyo: true });

      showToast(this, next ? 'خواندن خودکار روشن شد' : 'خواندن خودکار خاموش شد');
    });

    this.root.add(button);
  }

  // Sends the link to the game, with one short line, through the device's own
  // sharing sheet. Without a sheet the link is copied instead.
  shareGame() {
    const line = 'تیم آب را بازی کن و یاد بگیر چطور کمتر آب مصرف کنیم';
    const url = window.location.href;
    const message = `${line}\n${url}`;

    if (navigator.share) {
      navigator
        .share({ title: 'تیم آب', text: message, url })
        .catch(() => {
          // The sheet was closed without sending: nothing more to say.
        });
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(message)
        .then(() => showToast(this, 'پیوند کپی شد؛ برای دوستت بفرست.'))
        .catch(() => showToast(this, 'این دستگاه اجازهٔ فرستادن پیوند را نمی‌دهد.'));
      return;
    }

    showToast(this, 'این دستگاه اجازهٔ فرستادن پیوند را نمی‌دهد.');
  }

  // The speaker in the top bar: it turns the whole game's sound on and off,
  // and the choice is remembered on the device.
  paintSoundButton() {
    const button = this.add.container(44, 42);

    const face = this.add.graphics();
    face.fillStyle(COLORS.white, 0.95);
    face.fillCircle(0, 0, 21);
    button.add(face);

    const icon = this.add.image(0, 0, soundOn() ? 'icon-volume-2' : 'icon-volume-x');
    icon.setDisplaySize(22, 22);
    icon.setTint(soundOn() ? COLORS.teal : COLORS.muted);
    button.add(icon);

    button.setSize(52, 52).setInteractive({ useHandCursor: true });
    button.on('pointerup', () => {
      const next = !soundOn();
      attachAudio(this);
      setSoundOn(next);
      icon.setTexture(next ? 'icon-volume-2' : 'icon-volume-x');
      icon.setTint(next ? COLORS.teal : COLORS.muted);
      this.tweens.add({ targets: icon, scaleX: 1.2, scaleY: 1.2, duration: 120, yoyo: true });
    });

    this.root.add(button);
  }
}
