// «مسابقه‌های تیم»: every match the class played, the newest at the top, with
// the score of the champion team and a small gold cup for the matches it won.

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
import { loadMatches } from '../game/match.js';
import { loadNames } from '../game/names.js';
import { loadWins } from '../game/wins.js';
import { persianDate } from '../game/date.js';

const DESIGN_W = 380;
const DESIGN_H = 456;

const GOLD = 0xf2b93b;

export class TeamMatchesScene extends Phaser.Scene {
  constructor() {
    super('TeamMatches');
  }

  init(data) {
    // The screen the player came from, which the back button returns to.
    this.from = (data && data.from) || 'Map';
    this.names = loadNames();
    this.wins = loadWins();
    this.matches = loadMatches();
    this.saving = false;

    // The line of one row, which a tap brings under the list for a moment.
    this.words = null;
    this.wordsTimer = null;
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard.on('keydown', this.handleKey, this);
    // A tap anywhere else takes the line of the row away again.
    this.input.on('pointerdown', this.clearDetails, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard.off('keydown', this.handleKey, this);
      this.input.off('pointerdown', this.clearDetails, this);
    });
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  // Enter and Escape go back to the champion card; S saves the list.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
    else if (event.key.toLowerCase() === 's') this.saveCard();
  }

  leave() {
    this.scene.start('Champion', { from: this.from });
  }

  // The team with the most wins of the matches, or null when the class has not
  // played yet.
  champion() {
    const best = Math.max(0, ...TEAMS.map((team) => this.wins[team.id] || 0));
    if (best === 0) return null;

    return TEAMS.find((team) => (this.wins[team.id] || 0) === best);
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'مسابقه‌های تیم',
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

    // --- the scores of the three teams of one row, under the list ---
    this.words = this.add.container(0, DESIGN_H / 2 - 84);
    this.words.setAlpha(0);
    card.add(this.words);

    // --- the way back to the map, and the picture of the list ---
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
      text: 'ذخیرهٔ فهرست',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 12,
      onTap: () => this.saveCard()
    });
    save.setPosition(-(buttonWidth + 10) / 2, buttonY);
    card.add(save);
  }

  // Everything the card holds, at its own size.
  paintCard(card, cardWidth, cardHeight) {
    const top = -cardHeight / 2;
    const champion = this.champion();

    // --- the symbol and the name of the champion team, in its own colour ---
    const symbol = this.add.image(0, top + 30, 'icon-trophy');
    symbol.setDisplaySize(24, 24);
    symbol.setTint(champion ? GOLD : COLORS.gray);
    card.add(symbol);

    const name = label(
      this,
      champion ? this.names[champion.id] || champion.name : 'قهرمان کلاس',
      {
        size: 15,
        color: champion ? champion.color : COLORS.muted,
        bold: true,
        wrap: cardWidth - 80
      }
    ).setOrigin(0.5, 0);
    name.setPosition(0, top + 46);
    card.add(name);

    // --- one row per match, the newest at the top of the list ---
    const rows = this.matches.slice(-5).reverse();
    const rowsTop = top + 96;
    const rowHeight = 42;

    if (rows.length === 0) {
      const empty = label(this, 'هنوز مسابقه‌ای انجام نشده', {
        size: 13,
        color: COLORS.gray,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      empty.setPosition(0, rowsTop + 20);
      card.add(empty);
    }

    rows.forEach((match, row) => {
      const rowY = rowsTop + row * rowHeight;
      const lineY = rowY + 16;

      // the day of that match, small, at the right end of the row
      const date = label(this, persianDate(match.date), {
        size: 9,
        color: COLORS.gray
      }).setOrigin(1, 0.5);
      date.setPosition(cardWidth / 2 - 18, lineY);
      card.add(date);

      // the winner of that match, beside its date
      const winner = label(this, match.winner || '—', {
        size: 11,
        color: COLORS.deep,
        bold: true
      }).setOrigin(1, 0.5);
      winner.setPosition(cardWidth / 2 - 28 - date.width, lineY);
      card.add(winner);

      // the score of the champion team in that match, and the cup it won
      const index = champion ? TEAMS.indexOf(champion) : 0;
      const score = match.teams[index] ? match.teams[index].drops : 0;
      // The winner is stored with the names of that day, so the row is read
      // against the teams of the match itself.
      const won =
        !!champion &&
        !!match.teams[index] &&
        match.teams[index].name === match.winner;

      if (won) {
        const cup = this.add.image(-cardWidth / 2 + 24, lineY, 'icon-trophy');
        cup.setDisplaySize(16, 16);
        cup.setTint(GOLD);
        card.add(cup);
      }

      const points = label(this, toPersian(score), {
        size: 12,
        color: champion ? champion.color : COLORS.muted,
        bold: true
      }).setOrigin(0, 0.5);
      points.setPosition(-cardWidth / 2 + (won ? 40 : 26), lineY);
      card.add(points);

      // A tap on the row tells the scores of the three teams of that match.
      const zone = this.add.zone(0, lineY, cardWidth - 40, rowHeight - 8);
      zone.setInteractive();
      zone.on('pointerup', () => this.showScores(match));
      card.add(zone);

      // a thin line under every row
      const rule = this.add.graphics();
      rule.lineStyle(1, COLORS.mist, 1);
      rule.beginPath();
      rule.moveTo(-cardWidth / 2 + 26, rowY + rowHeight - 8);
      rule.lineTo(cardWidth / 2 - 18, rowY + rowHeight - 8);
      rule.strokePath();
      card.add(rule);
    });

    // --- the drops of the champion team in the matches of this list ---
    if (champion && rows.length > 0) {
      const place = TEAMS.indexOf(champion);
      const total = rows.reduce(
        (sum, match) => sum + (match.teams[place] ? match.teams[place].drops : 0),
        0
      );

      const symbol = this.add.image(cardWidth / 2 - 26, cardHeight / 2 - 122, 'icon-droplet');
      symbol.setDisplaySize(14, 14);
      symbol.setTint(champion.color);
      card.add(symbol);

      const line = label(
        this,
        `جمع ${toPersian(rows.length)} مسابقهٔ اخیر: ${toPersian(total)} قطره`,
        {
          size: 10,
          color: champion.color,
          bold: true
        }
      ).setOrigin(1, 0.5);
      line.setPosition(cardWidth / 2 - 38, cardHeight / 2 - 122);
      card.add(line);

      // --- the best score of the champion team, beside the total ---
      const best = rows.reduce(
        (found, match) => {
          const drops = match.teams[place] ? match.teams[place].drops : 0;
          return drops > found.drops ? { drops, date: match.date } : found;
        },
        { drops: -1, date: '' }
      );

      if (best.drops >= 0) {
        const cup = this.add.image(cardWidth / 2 - 26, cardHeight / 2 - 104, 'icon-trophy');
        cup.setDisplaySize(14, 14);
        cup.setTint(GOLD);
        card.add(cup);

        const score = label(
          this,
          `بهترین: ${toPersian(best.drops)} قطره · ${persianDate(best.date)}`,
          {
            size: 10,
            color: champion.color,
            bold: true
          }
        ).setOrigin(1, 0.5);
        score.setPosition(cardWidth / 2 - 38, cardHeight / 2 - 104);
        card.add(score);
      }
    }

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);
  }

  // The scores of the three teams of one match, said under the list in the
  // colour of each team and read from the right.
  showScores(match) {
    if (!this.words) return;

    this.words.removeAll(true);

    const pieces = match.teams.map((team, index) => {
      const base = TEAMS[index];
      return label(this, `${team.name} ${toPersian(team.drops)}`, {
        size: 10,
        color: base ? base.color : COLORS.muted,
        bold: true
      }).setOrigin(1, 0.5);
    });

    const gap = 12;
    const width =
      pieces.reduce((total, piece) => total + piece.width, 0) +
      gap * Math.max(0, pieces.length - 1);

    let cursor = width / 2;

    pieces.forEach((piece, index) => {
      piece.setPosition(cursor, 0);
      this.words.add(piece);
      cursor -= piece.width;

      if (index < pieces.length - 1) {
        const dot = label(this, '·', {
          size: 10,
          color: COLORS.gray
        }).setOrigin(0.5, 0.5);
        dot.setPosition(cursor - gap / 2, 0);
        this.words.add(dot);
        cursor -= gap;
      }
    });

    // A long name is drawn a little smaller, so the line stays inside the card.
    const room = DESIGN_W - 60;
    this.words.setScale(width > room ? room / width : 1);

    this.tweens.killTweensOf(this.words);
    this.words.setAlpha(1);

    if (this.wordsTimer) this.wordsTimer.remove(false);
    this.wordsTimer = this.time.delayedCall(4200, () => this.clearDetails());
  }

  // The line goes away again, on its own or with a tap elsewhere.
  clearDetails() {
    if (this.wordsTimer) {
      this.wordsTimer.remove(false);
      this.wordsTimer = null;
    }
    if (!this.words) return;

    this.tweens.killTweensOf(this.words);
    this.tweens.add({
      targets: this.words,
      alpha: 0,
      duration: 220
    });
  }

  // Puts the whole list into one picture and hands it to the device, so the
  // class can keep it or send it to the teacher.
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
        showToast(this, 'این دستگاه اجازه نمی‌دهد فهرست ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'فهرست ذخیره نشد؛ دوباره امتحان کن.');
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
    const name = 'مسابقه-های-تیم.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'مسابقه‌های تیم' })
        .then(() => showToast(this, 'فهرست ذخیره شد'))
        .catch(() => showToast(this, 'فهرست ذخیره نشد؛ دوباره امتحان کن.'));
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
      showToast(this, 'فهرست ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد فهرست ذخیره شود.');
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
