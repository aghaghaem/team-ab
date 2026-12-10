// «قهرمان کلاس»: the team with the most wins of the class matches, with its
// gold cup, and the wins of the three teams under it. The card can be saved as
// a picture.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  showToast,
  toPersian
} from '../ui/ui.js';
import { TEAMS } from '../game/teams.js';
import { loadNames } from '../game/names.js';
import { loadWins } from '../game/wins.js';
import { loadMatches, streakPlace } from '../game/match.js';
import { persianDate } from '../game/date.js';
import { todayKey } from '../game/challenge.js';
import { soundOn } from '../audio.js';
import { speak, stopSpeaking } from '../speech.js';

const DESIGN_W = 380;
const DESIGN_H = 400;

const GOLD = 0xf2b93b;
const GOLD_DARK = 0xc98f0f;

// The Persian month of a stored day, like «مهر» from «۷ مهر».
function monthName(key) {
  return persianDate(key).split(' ').slice(1).join(' ');
}

export class ChampionScene extends Phaser.Scene {
  constructor() {
    super('Champion');
  }

  init(data) {
    // The screen the teacher came from, which the back button returns to.
    this.from = (data && data.from) || 'Map';
    this.names = loadNames();
    this.wins = loadWins();
    this.matches = loadMatches();
    this.streak = streakPlace(this.matches);
    this.saving = false;
    this.announced = false;
  }

  create() {
    this.build();

    // The whole class hears who won, once, as the card opens.
    if (!this.announced && this.champions().length > 0) {
      this.announced = true;
      this.time.delayedCall(420, () => this.announce());
    }

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard.on('keydown', this.handleKey, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard.off('keydown', this.handleKey, this);
      stopSpeaking();
    });
  }

  // The card is said out loud: the device names the champion team. A device
  // with the sound off or without a Persian voice says nothing, and a small
  // message tells why.
  announce() {
    if (!soundOn()) {
      showToast(this, 'صدا خاموش است؛ نام قهرمان خوانده نشد.');
      return;
    }

    const names = this.champions()
      .map((team) => this.names[team.id] || team.name)
      .join(' و ');

    if (!speak(`قهرمان کلاس ${names} است.`)) {
      showToast(this, 'صدای فارسی در این دستگاه نیست.');
    }
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  // Enter and Escape leave the card; S saves it as a picture.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
    else if (event.key.toLowerCase() === 's') this.saveCard();
  }

  leave() {
    this.scene.start('Chart', { from: this.from });
  }

  // The teams with the most wins of the matches; none when the class has not
  // played a match yet.
  champions() {
    const best = Math.max(0, ...TEAMS.map((team) => this.wins[team.id] || 0));
    if (best === 0) return [];

    return TEAMS.filter((team) => (this.wins[team.id] || 0) === best);
  }

  // The team with the most wins of the matches played in this Persian month,
  // and how many it has; none when this month has no match yet. The teams of a
  // stored match stand in the order of TEAMS, so the winner is counted by place.
  monthChampion() {
    const month = monthName(todayKey());
    const matches = this.matches.filter((match) => monthName(match.date) === month);
    if (matches.length === 0) return { team: null, wins: 0 };

    const wins = TEAMS.map(() => 0);

    matches.forEach((match) => {
      const place = match.teams.findIndex((team) => team.name === match.winner);
      if (place >= 0 && place < wins.length) wins[place] += 1;
    });

    const best = Math.max(0, ...wins);
    if (best === 0) return { team: null, wins: 0 };

    return { team: TEAMS[wins.indexOf(best)], wins: best };
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'قهرمان کلاس',
      drops: 0,
      onBack: () => this.leave()
    });
    // The card counts wins, not drops, so the counter stays hidden.
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    this.paintCard(card, DESIGN_W, DESIGN_H);

    // --- the way to the map, and the picture of the card ---
    const buttonWidth = (DESIGN_W - 70) / 2;
    const buttonY = DESIGN_H / 2 - 44;

    const toMap = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 13,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition((buttonWidth + 10) / 2, buttonY);
    card.add(toMap);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ قهرمان',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 12,
      onTap: () => this.saveCard()
    });
    save.setPosition(-(buttonWidth + 10) / 2, buttonY);
    card.add(save);

    // --- the matches the champion team played, the newest at the top ---
    const matches = makeButton(this, {
      width: DESIGN_W - 100,
      height: 44,
      radius: 22,
      text: 'مسابقه‌های تیم',
      bg: COLORS.tealDark,
      size: 13,
      onTap: () => this.scene.start('TeamMatches', { from: this.from })
    });
    matches.setPosition(0, DESIGN_H / 2 - 98);
    card.add(matches);
  }

  // Everything the champion card holds, at its own size: the screen draws it and
  // so does the picture that «ذخیرهٔ قهرمان» makes.
  paintCard(card, cardWidth, cardHeight) {
    const top = -cardHeight / 2;
    const champions = this.champions();

    // --- the gold cup with the name of the champion, or no champion yet ---
    if (champions.length === 0) {
      const empty = label(this, 'هنوز قهرمانی نیست', {
        size: 17,
        color: COLORS.muted,
        bold: true,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      empty.setPosition(0, top + 58);
      card.add(empty);
    } else {
      const cup = this.add.image(0, top + 44, 'icon-trophy');
      cup.setDisplaySize(50, 50);
      cup.setTint(GOLD);
      card.add(cup);

      const names = champions
        .map((team) => this.names[team.id] || team.name)
        .join(' و ');

      const name = label(this, names, {
        size: 20,
        color: champions.length === 1 ? champions[0].color : COLORS.deep,
        bold: true,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      name.setPosition(0, top + 76);
      card.add(name);

      const wins = this.wins[champions[0].id] || 0;
      const count = label(this, `${toPersian(wins)} برد`, {
        size: 14,
        color: GOLD_DARK,
        bold: true
      }).setOrigin(0.5, 0);
      count.setPosition(0, name.y + name.height + 4);
      card.add(count);
    }

    // --- the champion of this month, under the wins of the class ---
    const month = this.monthChampion();
    const monthY = top + 146;
    const monthRight = cardWidth / 2 - 62;

    if (month.team) {
      const symbol = this.add.image(monthRight, monthY, `icon-${month.team.icon}`);
      symbol.setDisplaySize(16, 16);
      symbol.setTint(month.team.color);
      card.add(symbol);

      const name = this.names[month.team.id] || month.team.name;
      const line = label(this, `قهرمان این ماه: ${name} · ${toPersian(month.wins)} برد`, {
        size: 11,
        color: month.team.color,
        bold: true
      }).setOrigin(1, 0.5);
      line.setPosition(monthRight - 12, monthY);
      card.add(line);
    } else {
      const empty = label(this, 'این ماه مسابقه‌ای انجام نشده', {
        size: 11,
        color: COLORS.gray
      }).setOrigin(0.5, 0.5);
      empty.setPosition(0, monthY);
      card.add(empty);
    }

    // --- the three teams with their wins, one under the other ---
    const rowsTop = top + 174;
    const rowRight = cardWidth / 2 - 60;
    const rowLeft = -cardWidth / 2 + 40;

    TEAMS.forEach((team, index) => {
      const rowTop = rowsTop + index * 30;
      const centreY = rowTop + 12;

      const symbol = this.add.image(rowRight, centreY, `icon-${team.icon}`);
      symbol.setDisplaySize(18, 18);
      symbol.setTint(team.color);
      card.add(symbol);

      const name = label(this, this.names[team.id] || team.name, {
        size: 12,
        color: team.color,
        bold: true
      }).setOrigin(1, 0.5);
      name.setPosition(rowRight - 18, centreY);
      card.add(name);

      // Three wins in a row: three small gold cups beside the name of the team.
      if (this.streak === index) {
        const badgeX = name.x - name.width - 22;

        const plate = this.add.graphics();
        plate.fillStyle(COLORS.sand, 1);
        plate.fillRoundedRect(badgeX - 18, centreY - 8, 36, 16, 8);
        card.add(plate);

        for (let cup = -1; cup <= 1; cup++) {
          const trophy = this.add.image(badgeX + cup * 11, centreY, 'icon-trophy');
          trophy.setDisplaySize(10, 10);
          trophy.setTint(GOLD);
          card.add(trophy);
        }
      }

      const count = label(this, `${toPersian(this.wins[team.id] || 0)} برد`, {
        size: 12,
        color: COLORS.deep,
        bold: true
      }).setOrigin(0, 0.5);
      count.setPosition(rowLeft, centreY);
      card.add(count);

      // a thin line between the rows
      const rule = this.add.graphics();
      rule.lineStyle(1, COLORS.mist, 1);
      rule.beginPath();
      rule.moveTo(rowLeft, rowTop + 26);
      rule.lineTo(-rowLeft, rowTop + 26);
      rule.strokePath();
      card.add(rule);
    });

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);
  }

  // Puts the whole champion card into one picture and hands it to the device,
  // so the class can keep it or send it to the teacher.
  saveCard() {
    if (this.saving) return;
    this.saving = true;

    const shot = this.add.renderTexture(0, 0, DESIGN_W, DESIGN_H);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the card at its own size, off screen, drawn into the picture.
    const copy = this.add.container(-4000, -4000);
    copy.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));
    this.paintCard(copy, DESIGN_W, DESIGN_H);

    shot.capture(copy, {
      x: DESIGN_W / 2,
      y: DESIGN_H / 2,
      scale: 1,
      transform: 'local'
    });
    shot.render();
    copy.destroy(true);

    shot.snapshot((image) => {
      shot.destroy();
      this.saving = false;

      if (!image) {
        showToast(this, 'این دستگاه اجازه نمی‌دهد کارت قهرمان ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'کارت قهرمان ذخیره نشد؛ دوباره امتحان کن.');
      return;
    }

    // Twice the size, so the picture is sharp when it is printed or sent.
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/png');
    const name = 'کارت-قهرمان.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'قهرمان کلاس' })
        .then(() => showToast(this, 'کارت قهرمان ذخیره شد'))
        .catch(() => showToast(this, 'کارت قهرمان ذخیره نشد؛ دوباره امتحان کن.'));
      return;
    }

    // No picture sheet on this device: the picture is offered as a download.
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(this, 'کارت قهرمان ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد کارت قهرمان ذخیره شود.');
    }
  }

  dataUrlToFile(dataUrl, name) {
    if (typeof File !== 'function') return null;

    try {
      const parts = dataUrl.split(',');
      const mime = parts[0].match(/:(.*?);/)[1];
      const binary = window.atob(parts[1]);
      const bytes = new Uint8Array(binary.length);

      for (let index = 0; index < binary.length; index++) {
        bytes[index] = binary.charCodeAt(index);
      }
      return new File([bytes], name, { type: mime });
    } catch (error) {
      return null;
    }
  }
}
