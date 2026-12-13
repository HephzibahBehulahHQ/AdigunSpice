if (location.origin === 'https://adigunspice.hephzibahbehulah.com') {
  let embedded = false;
  try {
    embedded = parent !== window && parent.location.origin === location.origin && parent.location.hash === '#studio';
  } catch {
    // A cross-origin parent cannot host the protected Studio.
  }
  if (!embedded) location.replace('/#studio');
}
