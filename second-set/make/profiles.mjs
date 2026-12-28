// How each file is filled in, so no two files look the same. Nothing here changes a fact.
// fill: hand, type or comp (computer). form: the font the blank form is printed in. ink: pen colour.
const T = 'Times New Roman', A = 'Arial', BLUE = '#1c3a9e', NAVY = '#1a2a66', BLK = '#23232b';
const base = { form: T, fill: 'hand', hand: 'Kalam', type: 'SpecialElite', ink: BLUE, struck: 'lines', idv: 0, attest: '', pb: 'CourierPrime', firLab: 'en', firFill: 'comp', firGrid: false, med: 'type', dc: 'comp', injv: 'table' };
const P = {
  SS01: { hand: 'Kalam', ink: NAVY, struck: 'diag2', idv: 1, idHi: true, attest: 'stamp', firFill: 'type', type: 'CourierPrime', firLab: 'en', med: 'hand' },
  SS02: { hand: 'PatrickHand', ink: BLUE, struck: 'lines', idv: 0, attest: 'hand', firFill: 'comp', firGrid: true, firLab: 'en', med: 'type', type: 'SpecialElite', pb: 'CutiveMono' },
  SS03: { fill: 'type', type: 'SpecialElite', struck: 'lines', idv: 2, idHi: true, attest: 'stamp', firFill: 'comp', firLab: 'both', med: 'type', dc: 'comp', dcGrid: true },
  SS04: { hand: 'Handlee', ink: BLUE, struck: 'lines', idv: 1, attest: 'hand', firFill: 'type', type: 'SpecialElite', firLab: 'en', med: 'type', dc: 'comp', pb: 'CutiveMono' },
  SS05: { fill: 'type', type: 'CutiveMono', struck: 'lines', idv: 0, idHi: true, attest: '', firFill: 'comp', firLab: 'both', med: 'hand', hand: 'Kalam', ink: BLK, oneLine: true, sigSize: 0.7 },
  SS06: { hand: 'Kalam', ink: BLUE, struck: 'cross', idv: 2, idHi: true, sigHi: true, attest: 'hand', firFill: 'comp', firLab: 'both', firGrid: true, med: 'type', type: 'CourierPrime', injv: 'lines' },
  SS07: { hand: 'ArchitectsDaughter', ink: BLK, struck: 'lines', strikeRel: true, idv: 0, idHi: true, attest: 'stamp', firFill: 'comp', firLab: 'en', firGrid: true, med: 'comp', medHi: true, dc: 'comp', pb: 'CourierPrime', dobGap: 0.13 },
  SS08: { hand: 'ShortStack', ink: BLUE, struck: 'diag2', idv: 1, idHi: true, sigHi: true, attest: '', firFill: 'type', type: 'CutiveMono', firLab: 'en', med: 'hand', injv: 'lines' },
  SS09: { hand: 'Kalam', ink: BLK, struck: 'lines', idv: 2, attest: 'stamp', med: 'comp', dc: 'hand' },
  SS10: { fill: 'comp', comp: A, compBold: true, struck: 'lines', idv: 0, idHi: true, attest: 'stamp', firFill: 'type', type: 'SpecialElite', firLab: 'both', med: 'comp', pb: 'CourierPrime' },
  SS11: { hand: 'Handlee', ink: NAVY, struck: 'cross', idv: 1, attest: 'hand', firFill: 'comp', firLab: 'both', firGrid: true, med: 'type', type: 'CourierPrime', pb: 'CutiveMono' },
  SS12: { fill: 'comp', comp: T, struck: 'lines', strikeRel: true, idv: 2, idHi: true, sigHi: true, attest: '', firFill: 'type', type: 'CourierPrime', firLab: 'en', med: 'type', dc: 'type' },
  SS13: { hand: 'PatrickHand', ink: BLUE, struck: 'lines', idv: 0, idHi: true, sigHi: true, attest: 'stamp', firFill: 'comp', firLab: 'both', med: 'type', type: 'SpecialElite', dc: 'comp', dcGrid: true, medHi: true },
  SS14: { fill: 'type', type: 'CourierPrime', struck: 'lines', idv: 1, idHi: true, sigHi: true, attest: 'hand', hand: 'Kalam', firFill: 'comp', firLab: 'both', firGrid: true, med: 'hand', injv: 'table' },
  SS15: { hand: 'Kalam', ink: BLUE, struck: 'diag2', idv: 2, attest: 'stamp', firFill: 'comp', firLab: 'en', med: 'comp', injv: 'lines', pb: 'CourierPrime', sigSize: 0.75 },
};
// changes for one page of a file
const PAGE = { SS05p4: { stamp11: true, pb: 'CourierPrime' } };
export const styleFor = (id, page) => ({ ...base, ...P[id], ...(PAGE[`${id}p${page}`] || {}) });
