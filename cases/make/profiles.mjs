// How each file is filled in, so no two files look the same. Nothing here changes a fact.
// fill: hand, type or comp (computer). form: the font the blank form is printed in. ink: pen colour.
const T = 'Times New Roman', A = 'Arial', BLUE = '#1c3a9e', NAVY = '#1a2a66', BLK = '#23232b';
const base = { form: T, fill: 'hand', hand: 'Kalam', type: 'SpecialElite', ink: BLUE, struck: 'lines', idv: 0, attest: '', pb: 'CourierPrime', firLab: 'en', firFill: 'comp', firGrid: false, med: 'type', dc: 'comp', injv: 'table' };
const P = {
  UV01: { hand: 'Kalam', struck: 'lines', sigHi: true, attest: 'hand', idHi: true, firLab: 'both', firFill: 'comp', med: 'type', dc: 'comp', idv: 0 },
  UV02: { hand: 'PatrickHand', ink: NAVY, struck: 'diag2', idv: 1, attest: 'stamp', pb: 'CutiveMono', firGrid: true, med: 'hand', sexF: true },
  UV03: { fill: 'type', type: 'SpecialElite', struck: 'lines', idv: 2, idHi: true, attest: '', firFill: 'type', firLab: 'en', med: 'hand', dc: 'type', form: T },
  UV04: { hand: 'Handlee', ink: BLUE, struck: 'cross', idv: 0, attest: 'hand', firLab: 'both', med: 'type', injv: 'lines' },
  UV05: { fill: 'comp', comp: A, compBold: true, struck: 'lines', idv: 1, idHi: true, attest: 'stamp', firFill: 'comp', firGrid: true, med: 'comp', dc: 'comp', sexF: true, sigHi: true },
  UV06: { hand: 'ArchitectsDaughter', ink: BLK, struck: 'diag2', idv: 2, idHi: true, attest: '', pb: 'CutiveMono', firLab: 'en', firFill: 'type', type: 'CourierPrime', med: 'hand', sexF: true, form: T },
  UV07: { fill: 'type', type: 'CourierPrime', struck: 'lines', idv: 0, attest: 'stamp', firLab: 'both', firFill: 'comp', med: 'hand', hand: 'PatrickHand', injv: 'lines', ink: NAVY },
  UV08: { hand: 'Kalam', ink: BLK, struck: 'lines', strikeRel: true, idv: 1, idHi: true, attest: 'hand', sigHi: true, firFill: 'comp', firGrid: true, med: 'type', pb: 'CourierPrime' },
  UV09: { hand: 'ShortStack', ink: BLUE, struck: 'diag2', idv: 2, idHi: true, attest: '', firLab: 'both', med: 'comp', injv: 'table', sexF: true, medHi: true },
  UV10: { hand: 'PatrickHand', ink: BLUE, struck: 'lines', strikeRel: true, idv: 0, idHi: true, attest: 'stamp', firFill: 'type', type: 'CutiveMono', med: 'type', dc: 'hand', sexF: true },
  UV11: { fill: 'comp', comp: T, struck: 'lines', idv: 1, attest: 'hand', hand: 'Kalam', firGrid: true, med: 'type', type: 'SpecialElite', stamp11: true },
  UV12: { hand: 'Handlee', ink: NAVY, struck: 'lines', idv: 2, attest: 'stamp', firLab: 'both', med: 'comp', dc: 'comp', dcGrid: true, pb: 'CutiveMono', medHi: true },
  UV13: { hand: 'Kalam', ink: BLUE, struck: 'cross', idv: 0, idHi: true, attest: '', firFill: 'type', type: 'CourierPrime', med: 'hand', sexF: true, injv: 'lines' },
  UV14: { fill: 'type', type: 'CutiveMono', struck: 'lines', idv: 1, attest: 'stamp', firFill: 'comp', firLab: 'en', med: 'hand', hand: 'PatrickHand', ink: BLK },
  UV15: { hand: 'Kalam', ink: NAVY, struck: 'diag2', idv: 2, idHi: true, attest: 'hand', firFill: 'type', type: 'SpecialElite', firLab: 'en', med: 'type', sexF: true, sigHi: true },
  UV16: { hand: 'ShortStack', ink: BLK, struck: 'lines', idv: 0, attest: 'stamp', firLab: 'both', med: 'type', type: 'CourierPrime', injv: 'lines', pb: 'CutiveMono' },
  UV17: { hand: 'Kalam', ink: BLUE, form: 'TiroHindi', struck: 'lines', idv: 1, idHi: true, attest: 'hand', sigHi: true, firLab: 'both', firFill: 'comp', firGrid: true, med: 'comp', medHi: true, sexF: true },
  UV18: { hand: 'PatrickHand', ink: BLUE, struck: 'lines', idv: 2, attest: '', firFill: 'comp', firGrid: true, med: 'type', type: 'SpecialElite' },
  UV19: { fill: 'type', type: 'SpecialElite', struck: 'lines', idv: 0, idHi: true, attest: 'stamp', firLab: 'both', firFill: 'comp', med: 'type', dc: 'type', dcGrid: true, sigHi: true },
  UV20: { hand: 'ArchitectsDaughter', ink: BLUE, struck: 'lines', idv: 1, idHi: true, attest: 'hand', sigHi: true, firFill: 'comp', firLab: 'en', med: 'comp', dc: 'comp', sexF: true, pb: 'CutiveMono' },
  UV21: { hand: 'Handlee', ink: BLUE, struck: 'cross', idv: 2, attest: 'stamp', firLab: 'both', firGrid: true, med: 'type', type: 'CourierPrime', sexF: true },
  UV22: { fill: 'comp', comp: A, struck: 'lines', strikeRel: true, idv: 0, attest: '', firFill: 'comp', med: 'type', type: 'SpecialElite', dc: 'comp', sexF: true, form: T },
  UV23: { hand: 'Kalam', ink: NAVY, struck: 'diag2', idv: 1, idHi: true, attest: 'hand', sigHi: true, firFill: 'type', type: 'CourierPrime', med: 'hand', injv: 'table' },
  UV24: { hand: 'PatrickHand', ink: BLUE, struck: 'lines', idv: 2, attest: 'stamp', firLab: 'both', firFill: 'comp', firGrid: true, med: 'comp', injv: 'lines', type: 'SpecialElite', medHi: true },
  T1: { hand: 'Handlee', ink: BLK, struck: 'lines', idv: 1, idHi: true, attest: 'stamp', firFill: 'comp', firLab: 'both', med: 'type', sexF: true },
  T2: { fill: 'type', type: 'CourierPrime', struck: 'lines', idv: 2, attest: '', firFill: 'type', med: 'comp', dc: 'comp', pb: 'CutiveMono', sexF: true },
  T3: { hand: 'Kalam', ink: BLUE, struck: 'lines' },
  T4: { firFill: 'comp', firGrid: true },
  T5: { pb: 'CourierPrime' },
  T6: { hand: 'Kalam', ink: BLUE, type: 'CourierPrime', idv: 0, idHi: true },
};
// changes for one page of a file
const PAGE = {
  T3p2: { hand: 'PatrickHand', ink: NAVY, struck: 'diag2' }, T3p3: { fill: 'type', type: 'SpecialElite', struck: 'cross' },
  T4p2: { firGrid: false, firFill: 'type', type: 'SpecialElite' }, T4p3: { firLab: 'hifirst', firGrid: false },
  T5p1: { sexF: true }, T5p2: { stamp11: true, pb: 'CourierPrime' }, T5p3: { sexF: true, pbOrd: [0, 1, 2, 3, 4, 5, 6], pb: 'CutiveMono' }, UV24p4: { line24: true },
};
export const styleFor = (id, page) => ({ ...base, ...P[id], ...(PAGE[`${id}p${page}`] || {}) });
