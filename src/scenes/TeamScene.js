// «تیم من»: a card for every member of the water team, with a spoken intro,
// and the small about-the-game card behind it.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel
} from '../ui/ui.js';
import { TEAM, STAGES } from '../game/stages.js';
import { loadProgress } from '../game/state.js';
import { playMember } from '../audio.js';
import { haptic } from '../game/feedback.js';

const ORDER = ['mirab', 'ghatreban', 'abyar', 'abpari', 'abino'];

// The three members whose art is the same droplet get a colour of their own.
const TINTS = {
  abyar: 0xa8e0c0,
  abpari: 0xc0a6e8,
  abino: 0x9fd6c8
};

// Reads a Persian intro out loud on the device: no audio file to load.
function speak(text) {
  if (typeof window === 'undefined') return false;

  const synth = window.speechSynthesis;
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return false;

  try {
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'fa-IR';
    utterance.rate = 0.9;
    utterance.pitch = 1;

    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const persian = voices.find(
      (voice) => voice.lang && voice.lang.toLowerCase().indexOf('fa') === 0
    );
    if (persian) utterance.voice = persian;

    synth.speak(utterance);
    return true;
  } catch (error) {
    return false;
  }
}

export class TeamScene extends Phaser.Scene {
  constructor() {
    super('Team');
  }

  // The pictures of the characters are loaded and cut in the starting scene, so
  // a character's own picture is used when it sits in assets/, and the drawn
  // mascot stands in for it when there is no file.
  init() {
    this.progress = loadProgress();
    this.page = 0;
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    });

    // A keyboard moves through the cards, reads them out and opens the game's
    // own card, too.
    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-LEFT', () => this.turn(1));
    this.input.keyboard.on('keydown-RIGHT', () => this.turn(-1));
    this.input.keyboard.on('keydown-SPACE', () => this.listen(ORDER[this.page]));
    this.input.keyboard.on('keydown-ENTER', () => this.showAbout());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    this.scene.start('Home');
  }

  turn(step) {
    this.page = (this.page + step + ORDER.length) % ORDER.length;
    this.build();
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.about) {
      this.about.destroy(true);
      this.about = null;
    }
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf4fbff, 0xedf8ff, 0xe6f4fd, 0xdff0fa]));

    const bar = makeTopBar(this, {
      title: 'تیم من',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);

    const cardWidth = Math.min(w - 32, 460);
    const listTop = 80;
    const aboutHeight = 48;
    const listBottom = h - 16 - aboutHeight - 10;
    const gap = 8;
    const fitsColumn = (listBottom - listTop - gap * 4) / 5 >= 84;

    if (fitsColumn) {
      const cardHeight = (listBottom - listTop - gap * 4) / 5;
      ORDER.forEach((memberId, index) => {
        this.paintCard(
          index,
          w / 2,
          listTop + cardHeight / 2 + index * (cardHeight + gap),
          cardWidth,
          cardHeight
        );
      });
    } else {
      this.page = Math.min(this.page, ORDER.length - 1);
      const cardHeight = Math.max(120, Math.min(listBottom - listTop - 56, 280));
      this.paintCard(
        this.page,
        w / 2,
        listTop + cardHeight / 2,
        cardWidth,
        cardHeight
      );
      this.paintPager(w / 2, listTop + cardHeight + 26, w);
    }

    const about = makeButton(this, {
      width: Math.min(w - 40, 300),
      height: aboutHeight,
      radius: 22,
      text: 'دربارهٔ بازی',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 16,
      onTap: () => this.showAbout()
    });
    about.setPosition(w / 2, h - 16 - aboutHeight / 2);
    this.root.add(about);
  }

  paintPager(x, y, width) {
    ORDER.forEach((memberId, index) => {
      const dot = this.add.graphics();
      dot.fillStyle(index === this.page ? COLORS.teal : COLORS.gray, index === this.page ? 1 : 0.5);
      dot.fillCircle(x + (index - 2) * 24, y, index === this.page ? 7 : 5);
      this.root.add(dot);
    });

    const previous = this.add.container(Math.max(40, x + width / 2 - 46), y);
    const rightArrow = this.add.image(0, 0, 'icon-chevron-right');
    rightArrow.setDisplaySize(28, 28);
    rightArrow.setTint(COLORS.deep);
    previous.add(rightArrow);
    previous.setSize(56, 56);
    previous.setInteractive(
      new Phaser.Geom.Rectangle(-28, -28, 56, 56),
      Phaser.Geom.Rectangle.Contains
    );
    previous.on('pointerup', () => this.turn(-1));
    this.root.add(previous);

    const next = this.add.container(Math.min(width - 40, x - width / 2 + 46), y);
    const leftArrow = this.add.image(0, 0, 'icon-chevron-left');
    leftArrow.setDisplaySize(28, 28);
    leftArrow.setTint(COLORS.deep);
    next.add(leftArrow);
    next.setSize(56, 56);
    next.setInteractive(
      new Phaser.Geom.Rectangle(-28, -28, 56, 56),
      Phaser.Geom.Rectangle.Contains
    );
    next.on('pointerup', () => this.turn(1));
    this.root.add(next);
  }

  avatarTexture(memberId) {
    // A picture the user put in assets/ is cut to the character alone and wins;
    // a character without one shows the drawn mascot instead.
    if (this.textures.exists(`char-${memberId}`)) return `char-${memberId}`;

    return memberId === 'ghatreban' ? 'char-ghatreban' : 'char-mirab';
  }

  paintCard(index, x, y, width, height) {
    const memberId = ORDER[index];
    const member = TEAM[memberId];
    const unlocked = this.progress.team.includes(memberId);

    const card = this.add.container(x, y);
    card.add(panel(this, width, height, 18, COLORS.white, 0.97));

    // Tapping the card plays that member's own short sound.
    const field = this.add.zone(0, 0, width, height);
    field.setInteractive({ useHandCursor: true });
    field.on('pointerup', () => {
      if (unlocked) playMember(memberId);
    });
    card.add(field);

    const accent = this.add.graphics();
    accent.fillStyle(member.color, 1);
    accent.fillRoundedRect(width / 2 - 9, -height / 2 + 12, 5, height - 24, 3);
    card.add(accent);

    const avatarHeight = Math.min(height - 14, 96);
    const avatarWidth = (avatarHeight * 20) / 26;
    const avatarX = width / 2 - avatarWidth / 2 - 24;

    const avatar = this.add.image(avatarX, 2, this.avatarTexture(memberId));
    avatar.setDisplaySize(avatarWidth, avatarHeight);
    if (!unlocked) avatar.setTint(0x9fb3c0);
    else if (TINTS[memberId]) avatar.setTint(TINTS[memberId]);
    card.add(avatar);

    // Small motions on the two characters that carry a little tool with them.
    if (memberId === 'abpari') {
      const clock = this.add.image(
        avatarX - avatarWidth / 2 - 6,
        avatarHeight / 2 - 30,
        'icon-hourglass'
      );
      clock.setDisplaySize(26, 26);
      clock.setTint(unlocked ? COLORS.orange : COLORS.gray);
      card.add(clock);
      this.tweens.add({
        targets: clock,
        angle: 10,
        duration: 1900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    if (memberId === 'ghatreban') {
      const meter = this.add.image(
        avatarX - avatarWidth / 2 - 6,
        avatarHeight / 2 - 38,
        'icon-gauge'
      );
      meter.setDisplaySize(28, 28);
      meter.setTint(unlocked ? COLORS.green : COLORS.gray);
      card.add(meter);

      const glow = this.add.graphics();
      glow.fillStyle(COLORS.green, 0.35);
      glow.fillCircle(meter.x, meter.y, 22);
      card.add(glow);
      this.tweens.add({
        targets: glow,
        alpha: 0,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    const textRight = avatarX - avatarWidth / 2 - 14;
    const name = label(this, member.name, {
      size: height < 104 ? 13 : 16,
      color: unlocked ? COLORS.deep : COLORS.gray,
      bold: true,
      align: 'right'
    }).setOrigin(1, 0);
    name.setPosition(textRight, -height / 2 + (height < 104 ? 8 : 13));
    card.add(name);

    // The neighborhoods this member helped with, and whether one of them was
    // solved without a single wrong tap.
    const helped = STAGES.filter(
      (stage) => stage.keeper === memberId && this.progress.done.includes(stage.id)
    );
    const bronze = STAGES.some(
      (stage) => stage.keeper === memberId && this.progress.perfect.includes(stage.id)
    );

    // A little bronze medal at the bottom of the card for a no-mistake help.
    if (bronze) {
      const medal = this.add.graphics();
      medal.fillStyle(0xc98a4b, 1);
      medal.fillCircle(0, height / 2 - 26, 9);
      card.add(medal);

      const medalStar = this.add.image(0, height / 2 - 26, 'icon-star');
      medalStar.setDisplaySize(11, 11);
      medalStar.setTint(0xfff2e0);
      card.add(medalStar);
    }

    // A small star beside the name when more than one neighborhood was solved
    // with this member.
    if (helped.length > 1) {
      const star = this.add.image(
        name.x - name.width - 7,
        name.y + name.height / 2,
        'icon-star'
      );
      star.setDisplaySize(12, 12);
      star.setTint(COLORS.orange);
      card.add(star);
    }

    const introWrap = Math.max(90, textRight - (-width / 2 + 96));
    const intro = label(this, unlocked ? member.about : 'با پیشرفت بازی باز می‌شود.', {
      size: height < 104 ? 10 : 12,
      color: unlocked ? COLORS.muted : COLORS.gray,
      align: 'right',
      wrap: introWrap
    }).setOrigin(1, 0);
    intro.setPosition(textRight, name.y + name.height + 3);
    card.add(intro);

    // the listen button: a short spoken intro in Persian
    const radius = height < 104 ? 18 : 21;
    const speakButton = this.add.container(-width / 2 + 44, height / 2 - 34);

    const face = this.add.graphics();
    face.fillStyle(unlocked ? COLORS.teal : COLORS.gray, unlocked ? 1 : 0.5);
    face.fillCircle(0, 0, radius);
    speakButton.add(face);

    const speaker = this.add.image(0, 0, unlocked ? 'icon-volume-2' : 'icon-lock');
    speaker.setDisplaySize(radius * 1.1, radius * 1.1);
    speaker.setTint(COLORS.white);
    speakButton.add(speaker);

    speakButton.setSize(radius * 2.6, radius * 2.6);
    speakButton.setInteractive(
      new Phaser.Geom.Rectangle(-radius * 1.3, -radius * 1.3, radius * 2.6, radius * 2.6),
      Phaser.Geom.Rectangle.Contains
    );
    speakButton.on('pointerup', () => this.listen(memberId));
    card.add(speakButton);

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-width / 2 + 12, height / 2 - 10);
    card.add(signature);

    this.root.add(card);
  }

  listen(memberId) {
    const member = TEAM[memberId];
    if (!this.progress.team.includes(memberId)) {
      haptic('wrong');
      this.showToast('این کارت هنوز قفل است.');
      return;
    }

    const said = speak(`من ${member.name} هستم. ${member.about}`);
    haptic('tick');
    if (!said) this.showToast('معرفی صوتی در این دستگاه در دسترس نیست.');
  }

  showToast(message) {
    const { width, height } = this.scale.gameSize;
    const text = label(this, message, {
      size: 15,
      color: COLORS.white,
      wrap: Math.min(width - 96, 310)
    }).setOrigin(0.5);

    const boxWidth = Math.min(Math.max(text.width, 120) + 44, width - 28);
    const boxHeight = Math.max(52, text.height + 26);

    const face = this.add.graphics();
    face.fillStyle(COLORS.deep, 0.93);
    face.fillRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 16);

    const toast = this.add.container(width / 2, height - 84, [face, text]).setDepth(8000);
    toast.setAlpha(0);
    this.tweens.add({ targets: toast, alpha: 1, y: height - 100, duration: 200 });

    this.time.delayedCall(2200, () => {
      this.tweens.add({
        targets: toast,
        alpha: 0,
        duration: 240,
        onComplete: () => toast.destroy()
      });
    });
  }

  // The about-the-game card: the company mark, where the game comes from and
  // who made it.
  showAbout() {
    if (this.about) this.about.destroy(true);

    const { width: w, height: h } = this.scale.gameSize;
    const compact = h < 560;
    const layer = this.add.container(0, 0).setDepth(6000);
    this.about = layer;

    const shade = this.add.graphics();
    shade.fillStyle(COLORS.deep, 0.55);
    shade.fillRect(0, 0, w, h);
    layer.add(shade);

    const blocker = this.add.zone(w / 2, h / 2, w, h).setInteractive();
    layer.add(blocker);

    const cardWidth = Math.min(w - 40, 360);
    const cardHeight = Math.min(h - 70, 440);
    const card = this.add.container(w / 2, h / 2);
    card.add(panel(this, cardWidth, cardHeight, 26, COLORS.paper, 1));

    const logoSize = Math.min(compact ? 44 : 64, cardWidth * 0.18);
    const logo = this.add.image(0, -cardHeight / 2 + 20 + logoSize / 2, 'logo-water');
    logo.setDisplaySize(logoSize, logoSize);
    card.add(logo);

    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: compact ? 11 : 13,
      color: COLORS.deep,
      bold: true,
      wrap: cardWidth - 60
    }).setOrigin(0.5, 0);
    company.setPosition(0, logo.y + logoSize / 2 + 6);
    card.add(company);

    const site = label(this, 'khrw.ir', {
      size: compact ? 11 : 12,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    site.setPosition(0, company.y + company.height + 2);
    card.add(site);

    const title = label(this, 'دربارهٔ بازی', {
      size: compact ? 15 : 17,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(0, site.y + site.height + (compact ? 8 : 14));
    card.add(title);

    const about = label(
      this,
      'تیم آب یک بازی برای بچه‌های دبستان است. با میرآب، قطره‌بان، آب‌یار، آب‌پری و آبینو یاد می‌گیریم کجا آب هدر می‌رود و چطور با یک کار کوچک، آب کمتری مصرف کنیم.',
      { size: compact ? 11 : 13, color: COLORS.ink, wrap: cardWidth - 56 }
    ).setOrigin(0.5, 0);
    about.setPosition(0, title.y + title.height + 6);
    card.add(about);

    const signature = label(this, 'GH.MORADI', {
      size: 10,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);

    const close = makeButton(this, {
      width: cardWidth - 60,
      height: 50,
      text: 'بستن',
      bg: COLORS.teal,
      size: 18,
      onTap: () => {
        if (this.about) this.about.destroy(true);
        this.about = null;
      }
    });
    close.setPosition(0, cardHeight / 2 - 52);
    card.add(close);

    layer.add(card);
  }
}
