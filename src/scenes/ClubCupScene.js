import CupScene from './CupScene.js';
import { kitTexture } from '../art.js';
import { FLAG_H } from '../cup/flags.js';
import { TEAM_BY_ID } from '../league/teams.js';
import {
  loadClubCup, clearClubCup, nextUserMatch, recordUserMatch, simulateToEnd, groupStandings,
  currentRound, stageLabel, isFinished,
} from '../cup/clubCup.js';
import { t } from '../i18n.js';

const CLUB_CUP = { nextUserMatch, recordUserMatch, simulateToEnd, groupStandings, currentRound, stageLabel, isFinished };
// Flags are drawn at 2x (src/cup/flags.js); a kit as tall as the flag looks small next to
// it, so it gets a bit more.
const FLAG_TEXTURE_H = FLAG_H * 2;
const KIT_GROW = 1.25;

// The two club cups (src/cup/clubCup.js): the same screen as the nations cup, with kits
// instead of flags. data.kind: 'lib' (Copa Libertad) | 'sud' (Copa Sudamérica).
export default class ClubCupScene extends CupScene {
  constructor() {
    super('ClubCup');
  }

  init(data) {
    super.init(data);
    this.kind = data.kind ?? this.kind ?? 'lib';
    // The career mode keeps its own cup (src/career/career.js).
    this.storage = data.storage ?? null;
  }

  get inCareer() {
    return !!this.storage;
  }

  get logic() {
    return CLUB_CUP;
  }

  loadData() {
    return loadClubCup(this.kind, this.storage);
  }

  clearData() {
    clearClubCup(this.kind, this.storage);
  }

  picker() {
    return ['TeamSelect', { purpose: this.kind }];
  }

  sceneData(data) {
    return { ...data, kind: this.kind, storage: this.storage };
  }

  trophyKey() {
    return this.kind === 'lib' ? 'libCupBig' : `${this.kind}Cup`;
  }

  title() {
    return t(`clubCup.${this.kind}`);
  }

  wonText() {
    return t('clubCup.won', { cup: this.title() });
  }

  team(id) {
    return TEAM_BY_ID[id];
  }

  icon(x, y, id, scale) {
    const img = this.add.image(x, y, kitTexture(this, TEAM_BY_ID[id].home, ''));
    return img.setScale((scale * FLAG_TEXTURE_H * KIT_GROW) / img.height);
  }
}
