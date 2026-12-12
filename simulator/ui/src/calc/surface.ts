/** The educational calculator uses the same native definitions and views without a schematic workspace. */
export const IS_STANDALONE_CALC = typeof location !== 'undefined' && /^\/calc\/?$/.test(location.pathname);
export const STUDIO_ACTION_NOTE = 'Open Studio to place, simulate or apply values to a circuit.';
