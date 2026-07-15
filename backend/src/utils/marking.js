// Standardna boja obeležavanja matice na osnovu godine izleganja
// (međunarodni pčelarski kod — ponavlja se u ciklusu od 5 godina):
//   godina se završava na 1 ili 6 -> bela
//                         2 ili 7 -> žuta
//                         3 ili 8 -> crvena
//                         4 ili 9 -> zelena
//                         5 ili 0 -> plava
const COLOR_BY_LAST_DIGIT = {
  1: 'bela',   6: 'bela',
  2: 'zuta',   7: 'zuta',
  3: 'crvena', 8: 'crvena',
  4: 'zelena', 9: 'zelena',
  5: 'plava',  0: 'plava',
};

function markingColorForYear(year) {
  return COLOR_BY_LAST_DIGIT[Number(year) % 10] || 'neoznacena';
}

module.exports = { markingColorForYear };
