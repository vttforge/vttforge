/**
 * Is this the one client that should do world-level work?
 *
 * `game.user.isGM` is true on every Gamemaster's client, so work gated on it
 * runs once per Gamemaster online. Foundry names a single active one, and only
 * that client should migrate the world or write a shared document.
 */

interface GameUsers {
  readonly user?: { readonly id?: string | null; readonly isGM?: boolean } | null;
  readonly users?: { readonly activeGM?: { readonly id?: string | null } | null };
}

/**
 * True on the active Gamemaster's client. Where there is no user list to ask,
 * such as a unit test, the answer falls back to `game.user.isGM`.
 */
export function isActiveGm(game: GameUsers | undefined): boolean {
  if (!game?.user) return false;
  const activeGM = game.users?.activeGM;
  if (activeGM === undefined) return game.user.isGM === true;
  return activeGM !== null && activeGM.id === game.user.id;
}
