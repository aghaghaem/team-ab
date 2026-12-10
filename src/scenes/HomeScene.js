// The home screen: the company's mark, the game's name, Mir'ab and the three
// ways in — continue, the team, today's challenge.

import { COLORS, label, makeButton, paintSky, showToast } from '../ui/ui.js';
import { isChallengeDone } from '../game/challenge.js';
import { attachAudio, soundOn, setSoundOn } from '../audio.js';
import { autoReadOn, setAutoRead } from '../speech.js';
import { nightOn, setNight } from '../night.js';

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
    // A wide, short panel gets a smaller header so the buttons stay in view.
    const compact = h < 520;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this));

    // The company mark, with the game's name beneath it.
    const logoSize = compact ? Math.min(56, w * 0.14) : Math.min(88, Math.max(56, w * 0.17));
    const logoTop = compact ? 12 : 22;
    const logo = this.add.image(w / 2, logoTop + logoSize / 2, 'logo-water');
    logo.setDisplaySize(logoSize, logoSize);
    this.root.add(logo);

    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: compact ? 10 : 12,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    company.setPosition(w / 2, logoTop + logoSize + (compact ? 4 : 8));
    this.root.add(company);

    let heading = company.y + company.height;

    if (!compact) {
      const site = label(this, 'khrw.ir', {
        size: 11,
        color: COLORS.gray
      }).setOrigin(0.5, 0);
      site.setPosition(w / 2, company.y + company.height + 2);
      this.root.add(site);
      heading = site.y + site.height;
    }

    const title = label(this, 'تیم آب', {
      size: compact ? Math.min(30, w * 0.09) : Math.min(48, Math.max(30, w * 0.12)),
      color: COLORS.deep,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(w / 2, heading + (compact ? 8 : 12));
    this.root.add(title);

    const subtitle = label(this, 'مأموریت محله‌های مشهد', {
      size: compact ? 14 : 17,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    subtitle.setPosition(w / 2, title.y + title.height + 2);
    this.root.add(subtitle);

    // The buttons sit inside the view, clear of the phone's own bottom edge.
    const bottomInset = compact ? 18 : 34;
    const gap = compact ? 8 : 12;
    const shareHeight = 40;
    const buttonWidth = Math.min(w - 52, 360);
    const primaryHeight = compact ? 52 : 62;
    const secondaryHeight = compact ? 46 : 54;
    const shareY = h - bottomInset - shareHeight / 2;
    const secondaryY = shareY - shareHeight / 2 - gap - secondaryHeight / 2;
    const primaryY = secondaryY - secondaryHeight / 2 - gap - primaryHeight / 2;

    // Mir'ab fills the room left between the title and the buttons.
    const space = primaryY - primaryHeight / 2 - gap - (subtitle.y + subtitle.height);
    const heroHeight = Math.min(200, space, h * 0.26);

    if (heroHeight > 70) {
      const hero = this.add.image(w / 2, primaryY - primaryHeight / 2 - gap, 'char-mirab');
      hero.setDisplaySize(heroHeight * (20 / 26), heroHeight);
      hero.setOrigin(0.5, 1);
      this.root.add(hero);
      this.tweens.add({
        targets: hero,
        y: hero.y - 8,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    const primary = makeButton(this, {
      width: buttonWidth,
      height: primaryHeight,
      text: 'ادامه بازی',
      icon: 'droplet',
      bg: COLORS.teal,
      size: compact ? 20 : 23,
      onTap: () => this.openMap()
    });
    primary.setPosition(w / 2, primaryY);
    this.root.add(primary);

    const half = (buttonWidth - 12) / 2;
    const team = makeButton(this, {
      width: half,
      height: secondaryHeight,
      text: 'تیم من',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: compact ? 16 : 18,
      onTap: () => this.scene.start('Team')
    });
    team.setPosition(w / 2 + half / 2 + 6, secondaryY);
    this.root.add(team);

    // Today's challenge says on its own button whether it is already done.
    const challengeDone = isChallengeDone();
    const challenge = makeButton(this, {
      width: half,
      height: secondaryHeight,
      text: challengeDone ? 'چالش امروز\nانجام شد' : 'چالش امروز',
      bg: challengeDone ? COLORS.green : COLORS.deep,
      size: challengeDone ? (compact ? 13 : 15) : compact ? 16 : 18,
      onTap: () => this.scene.start('Challenge')
    });
    challenge.setPosition(w / 2 - half / 2 - 6, secondaryY);
    this.root.add(challenge);

    // The small way to pass the game on to a friend.
    const share = makeButton(this, {
      width: Math.min(buttonWidth * 0.62, 220),
      height: shareHeight,
      radius: shareHeight / 2,
      text: 'به دوستانت بگو',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 14,
      onTap: () => this.shareGame()
    });
    share.setPosition(w / 2, shareY);
    this.root.add(share);

    this.paintSoundButton();
    this.paintAutoReadButton();
    this.paintFinishButton(w);
    this.paintNightButton(w);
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

    button.setSize(52, 52);
    button.setInteractive(
      new Phaser.Geom.Rectangle(-26, -26, 52, 52),
      Phaser.Geom.Rectangle.Contains
    );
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

    button.setSize(52, 52);
    button.setInteractive(
      new Phaser.Geom.Rectangle(-26, -26, 52, 52),
      Phaser.Geom.Rectangle.Contains
    );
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

    button.setSize(52, 52);
    button.setInteractive(
      new Phaser.Geom.Rectangle(-26, -26, 52, 52),
      Phaser.Geom.Rectangle.Contains
    );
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

    button.setSize(52, 52);
    button.setInteractive(
      new Phaser.Geom.Rectangle(-26, -26, 52, 52),
      Phaser.Geom.Rectangle.Contains
    );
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
