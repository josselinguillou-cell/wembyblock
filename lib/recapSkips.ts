/**
 * Résumés de The CCB Network : logo pendant 4 s, puis publicité incrustée jusqu'à la 9e seconde, la même sur toutes (relevé du 2027-01-01).
 * Choix du propriétaire du site : départ à 9 s, sauf en 2026-27, à 5 s, pour garder le début du match, qui se joue sous la publicité.
 * Ajouter ici toute nouvelle vidéo de la chaîne.
 */
const ids = (list: string, skip: number) => list.trim().split(/\s+/).map((id) => [id, skip] as const);
const SKIPS = new Map([
  ...ids(`
  5KvCsruGAdc bz9Axl050C8 GnJP_1EU6Go yLGdPnOhqCA RfnC3tFR6U8 J2TmFRCtx7o Foz2D9keNmc k8McMEPbN64 2E2pR3HMkC8 na0eE6HkjRQ J-qIXhOfN54 m1TlIvJiaKg
  lgK_ym4OHi8 vy8G0ITkn7g 8L2ZIkW_etY gHgW2a1d4Is 7bIUsvmO_b0 oPnjdkJxciw Ldef3IfiVb4 7an8j4r1gAU IEHQugZChyk SrRUMKDf04s i47LWAACQRk ZzSxfMrCwIA
  SsX2n-DTERQ jpFECoRH7Pg d7L12tvTHKw TJJU6qZCuec TQ5Tt_L9NQQ wMOKr5vYp4w OMHS3Kx_kGU EHsMnFOVEpI z6MNsGcoHOk qtce8CHW3Xw h6-4btlPys8 j66Y1hLhL_Q
  GU4z5n1JZnU MmjhneAOPyo xymVouUa6kY uqzatE9O7Tk x4w8ThsmAF0 EOjvcT6Kbqw LwvA-BGJJkU aaF75A6E4Q0 tkqzPslku0I fS0TBFmVCBc xqAsP_9Jnz4 35WoSUSQG_0
  EpWFBs5jMQI BylNTGMp8mE nzlBD61Bi9c td0E3DWWVso vq5d8WLCm7I nlFXaD9cFpw rxQI5C7SkpM QfzKNyBaQHc b5ql_STpIM8 PGjHJgtpcmM SWjySFLVYpY CqFY7oxgXnc
  3FaKELNHcog VqoWR7pB5hI 7xQluzYxhcI sY4YGMW77oA ECk8gU7728c 9NuePFSwn-U IB0-kVKfdho M1_UJzMjCTs veOpFk5zhwA 0_FDwM4ndMs 4-Tsl52p25g YPdnaeWO4lw
  KZa93v4gWEQ _OuXqKY7V3k OUARm1s0ExA u9Qx_a4BANM o8oX5hTi4M0 -Hc25JaoO5Y 2Zvu1bT29VY 5nCvuA3pIPk 933F252fl7M PTOyn_Ka31o Le0QkQxf8qg ZgRg0eS8wNM
  lE4F3hOWAtg jdffsLTfI-M Y7NnIT87Rl4 tZL2J1NkcmE chVwWo0Z8-k JO-RPv4o1YY _q4FD7VZRuQ PLMsLVGahPk F2bSAxxDWCc o8dPjzezZYo Pdd7Ap02eDI 7ZitBSeSVsM
  iCd5KyCAJz4 TgZgj1EMPLE lckAQAC-Wtg BPMTL7pSd-w T5TvtFdM0OU j661Vq2qFc0 6frRQeHM2S8 CJreu-63oro LFiHH736kY8 NunkdrjYs88 m82lN57KV2k inOyoepZEc8
  dYFve8ezFo4 xBb5I23MkG4 Sa8Lq84M4VU GfT2TWGpXA0 FXogRAZAB5g Drm5dxCqosM SiPsPhLeCJs pamhaQn_bDU cdHYPP7qZA0 L3AKnMb-k-4 XwOG07pzXeE VL6LQ2dfFTU
  ZyrHakZE9yw 7Ae9yXWg9Ns TQDUTIbv09Q pyfMYsyMNBM wwC8HY__AZY imfuyN-Ae8Q oIL27SHhB5w p6qhnB6qWkg zvGUDTbI8ao VA5o1teSHm4 OJc_Qwz8mC4 2LjQ1YFPnOQ
  LOH27xQboWQ jYe3eXI8c-s qmeoNc1nkow nGVItFWzUNU 916LLhp3vVc FqshupmFlpA Hq3Ng2fE0dU 19OJ6hW3w_w fAPRLDBCyiY 7mojsRYbBLs rQkAkieUzfY FYMd5UFQ0cQ
  0WWAGFDHbKE 2NgtK_TmerU vBEeMaSdUpA qfhD1bUOrLM ri7wjUTjndc zbTugh8jY1w a6TyUbA3wdU DPQuN-_m7nU
  `, 9),
  // 2026-27
  ...ids(`
  c7drBws5qKE qKckfyVQdfw b0j8gOhTdc8 Xc9vrn9x2M8 NNOVRgiAovQ 5MZSdkqV8WA pXUW0p4PJTU MIYI4vpBJf4 myd5vu9cPyo ppS4Ee55dQg NoCZDy_762k dCNyTergXmU
  tdUGN7CcRPc bAuJY67tTyM S-4z-pnJQHw J8mzFApdK7o tSdMgNsdlbQ l-iPb8EUWAg S6vtrkPHLg0 onGtChxLJb8 Igi8fp1VKAU UFpG1biRSPc sAI9rSlyD3E TQM9UpBl5aQ
  TWBd_jJBUyk HxB6gmt3Slk
  `, 5),
]);

/** Secondes à passer au début d'un résumé de match */
export const recapSkip = (youtubeId: string): number => SKIPS.get(youtubeId) ?? 0;
