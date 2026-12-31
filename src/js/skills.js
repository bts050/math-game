// skills.js: the grade bands and the skill catalogue.
// Each skill names its curriculum and chapters so a later band (for example a
// grade 6 band on a different series) can map to another book without any
// change to stored data. Stored data refers to skills only by `id`, so never
// rename an id once it has shipped; add a new one instead.
//
// `order` is the unlock order within a band. `status` is 'planned' until the
// skill's templates ship in a later pull request, then 'ready'.

MG.skills = (() => {
  const BANDS = {
    g1: { id: 'g1', grade: 1, name: 'Grade 1', curriculum: 'Dimensions Math 1A and 1B' },
    g5: { id: 'g5', grade: 5, name: 'Grade 5', curriculum: 'Dimensions Math 5A and 5B' },
  };

  const DM = 'Dimensions Math';

  const SKILLS = [
    // Grade 1. Story to equation comes first: the workbooks show the facts are
    // solid but setting up the story is not.
    { id: 'g1.story_to_equation', band: 'g1', order: 1, priority: true, status: 'ready', name: 'Story to equation', curriculum: DM, chapters: '1A and 1B, every operations chapter', icon: '📖' },
    { id: 'g1.missing_numbers', band: 'g1', order: 2, priority: true, status: 'ready', name: 'Missing numbers and + or −', curriculum: DM, chapters: '1A ch. 4–7', icon: '❓' },
    { id: 'g1.number_bonds', band: 'g1', order: 3, name: 'Number bonds', curriculum: DM, chapters: '1A ch. 2, ch. 5', icon: '🔗', status: 'ready' },
    { id: 'g1.make_ten', band: 'g1', order: 4, name: 'Add: count on and make 10', curriculum: DM, chapters: '1A ch. 3, ch. 6', icon: '➕', status: 'ready' },
    { id: 'g1.subtract_from_ten', band: 'g1', order: 5, name: 'Subtract: count back and from 10', curriculum: DM, chapters: '1A ch. 4, ch. 7', icon: '➖', status: 'ready' },
    { id: 'g1.comparing_bars', band: 'g1', order: 6, name: 'Comparing with bars', curriculum: DM, chapters: '1B ch. 11', icon: '📊', status: 'ready' },
    { id: 'g1.tens_ones', band: 'g1', order: 7, name: 'Tens and ones', curriculum: DM, chapters: '1B ch. 12, ch. 16', icon: '🧮', status: 'ready' },
    { id: 'g1.within_100', band: 'g1', order: 8, name: 'Add and subtract within 100', curriculum: DM, chapters: '1B ch. 13, ch. 17', icon: '💯', status: 'ready' },

    // Grade 5
    { id: 'g5.tens', band: 'g5', order: 1, name: 'Multiply and divide by tens', curriculum: DM, chapters: '5A ch. 1, ch. 3', icon: '✖️', status: 'ready' },
    { id: 'g5.long_division', band: 'g5', order: 2, name: 'Long division', curriculum: DM, chapters: '5A ch. 3', icon: '➗', status: 'ready' },
    { id: 'g5.compensation', band: 'g5', order: 3, name: 'Mental math by compensation', curriculum: DM, chapters: '5A ch. 2', icon: '🧠', status: 'ready' },
    { id: 'g5.units_method', band: 'g5', order: 4, name: 'Units method', curriculum: DM, chapters: '5A ch. 2', icon: '📦', status: 'ready' },
    { id: 'g5.mixed_numbers', band: 'g5', order: 5, name: 'Add and subtract mixed numbers', curriculum: DM, chapters: '5A ch. 4', icon: '🍕', status: 'ready' },
    { id: 'g5.multiply_fractions', band: 'g5', order: 6, name: 'Multiply fractions', curriculum: DM, chapters: '5A ch. 5', icon: '🟦', status: 'ready' },
    { id: 'g5.fraction_word_problems', band: 'g5', order: 7, priority: true, name: 'Fraction word problems', curriculum: DM, chapters: '5A ch. 6', icon: '📝', status: 'ready' },
    { id: 'g5.decimals', band: 'g5', order: 8, name: 'Decimals', curriculum: DM, chapters: '5B ch. 9, ch. 10', icon: '🔢', status: 'ready' },
    { id: 'g5.ratio', band: 'g5', order: 9, name: 'Ratio', curriculum: DM, chapters: '5B ch. 13', icon: '⚖️', status: 'ready' },
    { id: 'g5.rate', band: 'g5', order: 10, name: 'Rate', curriculum: DM, chapters: '5B ch. 14', icon: '⏱️', status: 'ready' },
    { id: 'g5.percentage', band: 'g5', order: 11, name: 'Percentage', curriculum: DM, chapters: '5B ch. 15', icon: '💲', status: 'ready' },
  ].map((s) => ({ status: 'planned', priority: false, ...s }));

  function forBand(bandId) {
    return SKILLS.filter((s) => s.band === bandId).sort((a, b) => a.order - b.order);
  }

  function byId(id) {
    return SKILLS.find((s) => s.id === id) || null;
  }

  return { BANDS, SKILLS, forBand, byId };
})();
