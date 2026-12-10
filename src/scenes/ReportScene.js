// «کارنامهٔ آب من»: the child's own report card — the company mark, how many
// neighborhoods are solved, the drops collected and the team that was freed.
// The card can be saved as a picture to show a teacher or a parent.

import {
  COLORS,
  label,
  listenButton,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  showToast,
  toPersian
} from '../ui/ui.js';
import { STAGES, TEAM, isGoldenTeam } from '../game/stages.js';
import { loadProgress } from '../game/state.js';

const ORDER = ['mirab', 'ghatreban', 'abyar', 'abpari', 'abino'];

const TINTS = {
  abyar: 0xa8e0c0,
  abpari: 0xc0a6e8,
  abino: 0x9fd6c8
};

// The colour of the small medal a neighborhood earns when the child finished it
// without a single wrong tap.
const BRONZE = 0xb87333;
const BRONZE_DARK = 0x8a5a2b;

const DESIGN_W = 380;
const DESIGN_H = 560;

export class ReportScene extends Phaser.Scene {
  constructor() {
    super('Report');
  }

  init() {
    this.progress = loadProgress();
    this.saving = false;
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
      title: 'کارنامهٔ آب من',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);

    // One card drawn at a fixed design size and scaled to fit, so it keeps its
    // proportions on a phone, a tablet and a wide window.
    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));
    this.paintCardContent(card);

    // --- the buttons under the card, the speaker and the signature ---
    const buttonWidth = 96;
    const rowWidth = 348;
    const rowRight = rowWidth / 2;
    const rowY = DESIGN_H / 2 - 56;

    const toMap = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 11,
      onTap: () => this.leave()
    });
    toMap.setPosition(rowRight - buttonWidth / 2, rowY);
    card.add(toMap);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ کارنامه',
      bg: COLORS.green,
      size: 11,
      onTap: () => this.saveReport()
    });
    save.setPosition(rowRight - buttonWidth * 1.5 - 6, rowY);
    card.add(save);

    const guide = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'راهنمای معلم',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 11,
      onTap: () => this.scene.start('Teacher', { from: 'Report' })
    });
    guide.setPosition(rowRight - buttonWidth * 2.5 - 12, rowY);
    card.add(guide);

    // The speaker reads the report out loud, beside the save button.
    const solved = STAGES.filter((stage) => this.progress.done.includes(stage.id)).length;
    const spoken = `در کارنامهٔ آب من، ${toPersian(solved)} از ${toPersian(
      STAGES.length
    )} محله حل شده، ${toPersian(this.progress.drops)} قطره جمع شده و ${toPersian(
      this.progress.perfect.length
    )} محله بی‌اشتباه بوده.`;

    card.add(listenButton(this, spoken, -rowRight + 24, rowY, 23));

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-DESIGN_W / 2 + 16, DESIGN_H / 2 - 14);
    card.add(signature);
  }

  /// Everything the report card holds, at its design size: the screen draws it,
  /// and so does the saved picture.
  paintCardContent(card) {
    const top = -DESIGN_H / 2;

    const logo = this.add.image(0, top + 20 + 26, 'logo-water');
    logo.setDisplaySize(52, 52);
    card.add(logo);

    const company = label(this, 'آب منطقه‌ای خراسان رضوی', {
      size: 13,
      color: COLORS.deep,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    company.setPosition(0, logo.y + 26 + 6);
    card.add(company);

    const site = label(this, 'khrw.ir', {
      size: 11,
      color: COLORS.muted
    }).setOrigin(0.5, 0);
    site.setPosition(0, company.y + company.height + 1);
    card.add(site);

    const title = label(this, 'کارنامهٔ آب من', {
      size: 21,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(0, site.y + site.height + 10);
    card.add(title);

    // the two lines of the summary: the neighborhoods and the drops
    const solved = STAGES.filter((stage) => this.progress.done.includes(stage.id)).length;

    const neighborhoods = label(
      this,
      `${toPersian(solved)} از ${toPersian(STAGES.length)} محله حل شده`,
      { size: 14, color: COLORS.ink, bold: true }
    ).setOrigin(0.5, 0);
    neighborhoods.setPosition(0, title.y + title.height + 10);
    card.add(neighborhoods);

    const drops = label(this, `${toPersian(this.progress.drops)} قطره`, {
      size: 14,
      color: COLORS.ink,
      bold: true
    }).setOrigin(0.5, 0);
    drops.setPosition(0, neighborhoods.y + neighborhoods.height + 2);
    card.add(drops);

    // how many neighborhoods were solved without a single wrong tap
    const perfect = label(
      this,
      `${toPersian(this.progress.perfect.length)} محله بی‌اشتباه`,
      { size: 13, color: COLORS.ink, bold: true }
    ).setOrigin(0.5, 0);
    perfect.setPosition(0, drops.y + drops.height + 2);
    card.add(perfect);

    // A golden team solved all five neighborhoods without a wrong tap.
    let lastLine = perfect;
    if (isGoldenTeam(this.progress)) {
      const golden = label(this, 'تیم طلایی', {
        size: 13,
        color: 0xc98f0f,
        bold: true
      }).setOrigin(0.5, 0);
      golden.setPosition(0, perfect.y + perfect.height + 2);
      card.add(golden);
      lastLine = golden;
    }

    // --- the row of the five neighborhoods ---
    const badgeY = lastLine.y + lastLine.height + 26;
    const badgeGap = 52;

    STAGES.forEach((stage, index) => {
      const x = (index - (STAGES.length - 1) / 2) * badgeGap;
      const done = this.progress.done.includes(stage.id);

      const plate = this.add.graphics();
      plate.fillStyle(done ? stage.color : COLORS.gray, 1);
      plate.fillCircle(x, badgeY, 22);
      card.add(plate);

      const icon = this.add.image(x, badgeY, `icon-${stage.icon}`);
      icon.setDisplaySize(20, 20);
      icon.setTint(COLORS.white);
      card.add(icon);

      if (done) {
        const checkPlate = this.add.graphics();
        checkPlate.fillStyle(COLORS.white, 1);
        checkPlate.fillCircle(x + 14, badgeY - 14, 9);
        card.add(checkPlate);

        const check = this.add.image(x + 14, badgeY - 14, 'icon-check');
        check.setDisplaySize(13, 13);
        check.setTint(COLORS.green);
        card.add(check);
      }

      // A small bronze medal for the neighborhoods the child finished with no
      // wrong tap at all.
      if (this.progress.perfect.includes(stage.id)) {
        const medal = this.add.graphics();
        medal.fillStyle(BRONZE, 1);
        medal.fillCircle(x - 14, badgeY - 14, 9);
        card.add(medal);

        const star = this.add.image(x - 14, badgeY - 14, 'icon-star');
        star.setDisplaySize(11, 11);
        star.setTint(COLORS.white);
        card.add(star);
      }

      const name = label(this, stage.name, {
        size: 9,
        color: done ? COLORS.deep : COLORS.gray,
        bold: true,
        wrap: badgeGap - 6
      }).setOrigin(0.5, 0);
      name.setPosition(x, badgeY + 26);
      card.add(name);
    });

    // --- the row of the five team cards, coloured only when they are free ---
    const memberY = badgeY + 96;
    const memberGap = 6;
    const memberWidth = 60;
    const memberHeight = 84;
    const rowWidth = memberWidth * ORDER.length + memberGap * (ORDER.length - 1);

    ORDER.forEach((memberId, index) => {
      const member = TEAM[memberId];
      const free = this.progress.team.includes(memberId);
      const x = -rowWidth / 2 + memberWidth / 2 + index * (memberWidth + memberGap);

      card.add(panelAt(this, x, memberY, memberWidth, memberHeight, free));

      const avatarHeight = 40;
      const avatar = this.add.image(x, memberY - 10, member.texture);
      avatar.setDisplaySize((avatarHeight * 20) / 26, avatarHeight);
      if (!free) avatar.setTint(0x9fb3c0);
      else if (TINTS[memberId]) avatar.setTint(TINTS[memberId]);
      card.add(avatar);

      const name = label(this, member.name, {
        size: 9,
        color: free ? COLORS.deep : COLORS.gray,
        bold: true,
        wrap: memberWidth - 4
      }).setOrigin(0.5, 0);
      name.setPosition(x, memberY + 18);
      card.add(name);
    });

    // --- the small chart: one bar per neighborhood, as tall as the work the
    // child did in it, with the member who helped below it ---
    const chartTitle = label(this, 'هر محله را با کدام عضو تمام کردی', {
      size: 11,
      color: COLORS.muted,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    chartTitle.setPosition(0, memberY + 54);
    card.add(chartTitle);

    const chart = this.add.graphics();
    const baseline = memberY + 108;
    const barWidth = 24;
    const barGap = 16;
    const chartWidth = STAGES.length * barWidth + (STAGES.length - 1) * barGap;
    const chartLeft = -chartWidth / 2;

    STAGES.forEach((stage, index) => {
      const done = this.progress.done.includes(stage.id);
      const height = done ? 34 : 5;
      const x = chartLeft + index * (barWidth + barGap);

      chart.fillStyle(done ? stage.color : COLORS.gray, done ? 1 : 0.5);
      chart.fillRoundedRect(x, baseline - height, barWidth, height, 5);

      const keeper = label(this, TEAM[stage.keeper].name, {
        size: 9,
        color: done ? COLORS.deep : COLORS.gray,
        wrap: barWidth + 16
      }).setOrigin(0.5, 0);
      keeper.setPosition(x + barWidth / 2, baseline + 4);
      card.add(keeper);
    });

    card.add(chart);

    // --- the sentence at the bottom of the card: how many neighborhoods were
    // finished without a single wrong tap ---
    const noMistake = label(
      this,
      `${toPersian(this.progress.perfect.length)} محله را بی‌اشتباه تمام کردی.`,
      {
        size: 10,
        color: BRONZE_DARK,
        bold: true,
        wrap: DESIGN_W - 130
      }
    ).setOrigin(0.5, 0);
    noMistake.setPosition(0, DESIGN_H / 2 - 26);
    card.add(noMistake);
  }

  /// Puts the whole card into one picture and hands it to the device, so it
  /// can be kept or sent to the teacher.
  saveReport() {
    if (this.saving) return;
    this.saving = true;

    const shot = this.add.renderTexture(0, 0, DESIGN_W, DESIGN_H);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the card at its own size, off screen, drawn into the picture.
    const copy = this.add.container(-4000, -4000);
    copy.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));
    this.paintCardContent(copy);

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
        showToast(this, 'این دستگاه اجازه نمی‌دهد کارنامه ذخیره شود.');
        return;
      }
      this.deliverImage(image);
    });
  }

  deliverImage(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (image.complete) {
      this.sharePicture(image);
      return;
    }

    image.onload = () => this.sharePicture(image);
    image.onerror = () => showToast(this, 'کارنامه ذخیره نشد؛ دوباره امتحان کن.');
  }

  sharePicture(image) {
    // Twice the size, so the picture is sharp when it is printed or sent.
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = DESIGN_W * scale;
    canvas.height = DESIGN_H * scale;

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/png');
    const name = 'کارنامه-آب-من.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'کارنامهٔ آب من' })
        .then(() => showToast(this, 'کارنامه ذخیره شد'))
        .catch(() => showToast(this, 'کارنامه ذخیره نشد؛ دوباره امتحان کن.'));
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
      showToast(this, 'کارنامه ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد کارنامه ذخیره شود.');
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

// A small rounded card for one member of the team, at a position on the card.
function panelAt(scene, x, y, width, height, free) {
  const graphics = scene.add.graphics();
  graphics.fillStyle(COLORS.white, free ? 0.98 : 0.6);
  graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 12);
  graphics.lineStyle(2, free ? COLORS.mist : COLORS.gray, 0.9);
  graphics.strokeRoundedRect(x - width / 2 + 1, y - height / 2 + 1, width - 2, height - 2, 11);
  return graphics;
}
