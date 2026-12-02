import { buildTree, type BuiltTree, type TreeDef } from './tree'

/**
 * Opening trees, up to about the 8th move. Format: see src/learn/tree.ts.
 * Frequencies describe club play (roughly 500 to 1500), not master games.
 * Every one of your moves is checked by Stockfish (ENGINE=1 npx vitest run src/learn).
 */
export const TREE_DEFS: TreeDef[] = [
  /* ================================================================ Italienne (Blancs) */
  {
    id: 'italienne',
    name: 'Partie italienne',
    side: 'w',
    lineId: 'italienne',
    blurb: 'Ton répertoire complet après 1.e4 e5 : l’italienne calme (c3, d3, roque, Te1) et la bonne réponse à chaque écart des Noirs, pièges compris.',
    lines: [
      {
        name: 'La ligne principale',
        moves: `e4 {Le pion prend le centre et ouvre la route à ton fou f1 et à ta dame.}
          e5@3 {La réponse la plus jouée à ton niveau : les Noirs prennent aussi leur part du centre.}
          Nf3 {Le cavalier se développe vers le centre et attaque tout de suite le pion e5.}
          Nc6@3 {Le cavalier défend e5 en se développant.}
          Bc4 {C’est la partie italienne : le fou vise f7, le point faible des Noirs, défendu seulement par leur roi.}
          Bc5@3 {Le fou noir fait pareil et vise f2.}
          c3 {Prépare d4 : si les Noirs laissent faire, tu prendras tout le centre. Et le fou c4 aura une case de retraite en b3 puis c2.}
          Nf6@3 {Le cavalier attaque ton pion e4.}
          d3 {On défend e4 tranquillement et on garde d4 pour plus tard : c’est l’italienne calme, solide et sans théorie folle.}
          d6@3 {Les Noirs soutiennent e5 et libèrent leur fou c8.}
          O-O {Le roi à l’abri avant d’ouvrir le jeu.}
          O-O {Les Noirs roquent aussi.}
          Re1 {La tour soutient e4 et prépare d4. Le plan ensuite : Cbd2-f1-g3, pour rapprocher les pièces du roi noir.}
          a6@2 {Les Noirs préparent ...Fa7, pour garder leur fou si tu joues d4 ou b4.}
          Bb3 {Le fou recule de lui-même avant d’être chassé par ...b5 ou ...Ca5, et il reste braqué sur f7. Suite du plan : h3, Cbd2-f1-g3.}`,
      },
      {
        name: 'Si 7...Fg4',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1
          Bg4@2 {Le fou noir cloue ton cavalier f3 sur ta dame.}
          h3 {On pose tout de suite la question au fou. S’il prend en f3, ta dame reprend : tu as la paire de fous et une dame active. S’il recule en h5, g4 peut le chasser plus tard.}`,
      },
      {
        name: 'Si 5...d5',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3
          d5@1 {Les Noirs ouvrent le centre trop tôt : ce coup laisse e5 plus faible.}
          exd5 {On prend : le pion d5 disparaît et le pion e5 n’a plus de soutien.}
          Nxd5 {Les Noirs reprennent avec le cavalier.}
          Qb3 {Double attaque : ta dame vise le cavalier d5 et le pion f7 en même temps (avec le fou c4). Les Noirs ne peuvent pas tout défendre : tu vas gagner du matériel ou garder une grosse initiative.}`,
      },
      {
        name: 'Si 4...d6',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3
          d6@2 {Les Noirs soutiennent e5 avant de sortir leur cavalier.}
          d4 {Ici, on prend le centre tout de suite ! Les Noirs n’ont pas joué ...Cf6 : rien n’attaque e4. Après ...exd4 cxd4, tu as deux pions au centre ; si ...Fb4+, réponds Fd2.}`,
      },
      {
        name: 'Si 3...Cf6 et 4...Fe7',
        moves: `e4 e5 Nf3 Nc6 Bc4
          Nf6@2 {La défense des deux cavaliers : les Noirs attaquent e4 tout de suite.}
          d3 {On défend e4 simplement. Pas besoin d’apprendre les lignes folles de 4.Cg5 : le même plan calme fonctionne très bien.}
          Be7@2 {Le fou se range sagement en e7.}
          O-O O-O
          Re1 {La tour soutient e4.}
          d6
          c3 {Comme d’habitude : c3 prépare d4 et donne une case de retraite à ton fou.}
          Bg4@2 {Le fou cloue ton cavalier.}
          h3 {On demande au fou de choisir tout de suite, comme dans la ligne principale.}`,
      },
      {
        name: 'Si 3...Cf6 et 4...Fc5',
        moves: `e4 e5 Nf3 Nc6 Bc4 Nf6 d3
          Bc5@3 {Le fou sort en c5 : on va retrouver la ligne principale.}
          c3 {Et voilà : la même position que dans la ligne principale après 4.c3 Cf6 5.d3, par un autre chemin.}`,
      },
      {
        name: 'Piège : 3...Cd4',
        moves: `e4 e5 Nf3 Nc6 Bc4
          Nd4@x {Un piège très joué en blitz : le cavalier saute en d4 et abandonne la défense de e5.}
          Nxd4 {Prends le cavalier ! Surtout pas Cxe5?, qui tombe dans le piège : ...Dg5 attaque à la fois le cavalier e5 et g2.}
          exd4 {Les Noirs reprennent.}
          O-O {Le roi à l’abri d’abord : les Noirs ont perdu du temps avec leur cavalier, toi tu développes.}
          Nf6
          d3 {Le pion d4 noir bloque le centre mais il est faible. Ensuite : Cd2, f4 ou c3 pour l’attaquer. Tu es nettement mieux.}`,
      },
      {
        name: 'Si 3...d6',
        moves: `e4 e5 Nf3 Nc6 Bc4
          d6@1 {Solide mais passif : le fou f8 reste enfermé derrière le pion d6.}
          c3 {Le plan habituel : c3 prépare d4.}
          Nf6 {Une imprécision : le fou f8 enfermé ne peut pas aider à défendre f7.}
          Ng5 {Attaque ! Le cavalier et le fou visent f7, qui n’est défendu que par le roi.}
          d5 {La seule défense : les Noirs bouchent la diagonale du fou.}
          exd5 Nxd5
          d4 {On ouvre le centre pendant que le roi noir y est encore. f7 reste faible : tu as une grosse initiative.}`,
      },
      {
        name: 'Défense Philidor : 2...d6',
        moves: `e4 e5 Nf3
          d6@2 {La défense Philidor : solide, mais elle enferme le fou f8.}
          d4 {Contre ...d6, on frappe tout de suite au centre.}
          exd4@3 {Les Noirs lâchent le centre.}
          Nxd4 {Ton cavalier est superbe au centre et ton pion e4 contrôle le terrain.}
          Nf6
          Nc3 {Défend e4 en développant.}
          Be7
          Bc4 {Le fou vise f7, comme dans l’italienne.}
          O-O O-O
          Re8
          Re1 {Tout est développé, et tu as plus d’espace : tu es mieux.}`,
      },
      {
        name: 'Philidor : 3...Fg4',
        moves: `e4 e5 Nf3 d6 d4
          Bg4@2 {Le fou cloue ton cavalier, mais ce coup est imprécis.}
          dxe5 {On prend : le pion e5 est attaqué deux fois et le cavalier f3 n’est plus vraiment cloué.}
          Bxf3 {Sinon les Noirs perdraient un pion.}
          Qxf3 {La dame reprend et se rapproche de f7.}
          dxe5
          Bc4 {Fou et dame visent f7 : tu menaces Dxf7 mat !}
          Nf6 {Le seul bon coup : le cavalier bloque la dame.}
          Qb3 {Double attaque : la dame vise à la fois f7 et b7.}
          Qe7 {Défend f7.}
          Nc3 {On développe en gardant la pression : les Noirs ne pourront pas protéger b7 et f7 tranquillement.}`,
      },
      {
        name: 'Défense russe : 2...Cf6',
        moves: `e4 e5 Nf3
          Nf6@1 {La défense russe : les Noirs contre-attaquent e4 au lieu de défendre e5.}
          Nxe5 {On prend le pion e5.}
          d6@3 {Le bon coup : les Noirs chassent d’abord ton cavalier avant de reprendre e4.}
          Nf3 {Le cavalier recule.}
          Nxe4
          d4 {Le centre est à toi.}
          d5
          Bd3 {Attaque le cavalier e4 et vise h7.}
          Be7 O-O Nc6
          c4 {Attaque d5 : le cavalier e4 va perdre son soutien.}`,
      },
      {
        name: 'Piège russe : 3...Cxe4 et 4...Cf6',
        moves: `e4 e5 Nf3 Nf6 Nxe5
          Nxe4@x {L’erreur la plus fréquente : les Noirs reprennent le pion tout de suite.}
          Qe2 {La dame attaque le cavalier e4 sur la colonne e. Si les Noirs le bougent, ton cavalier e5 peut partir avec échec à la découverte.}
          Nf6@x {Ça a l’air naturel, mais c’est une gaffe.}
          Nc6+ {Échec à la découverte de ta dame e2, et ton cavalier attaque la dame d8 : tu gagnes la dame !}`,
      },
      {
        name: 'Piège russe : 3...Cxe4 et 4...De7',
        moves: `e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2
          Qe7@2 {La meilleure défense : la dame noire se met en face de la tienne.}
          Qxe4 {Tu prends le cavalier : il n’était défendu par rien, ton cavalier e5 bouchait la colonne.}
          d6 {Le pion attaque ton cavalier, cloué devant ta dame.}
          d4 {Le cavalier est défendu. Après ...dxe5 dxe5, tu restes avec un pion de plus.}`,
      },
      {
        name: 'Piège Damiano : 2...f6 et 3...fxe5',
        moves: `e4 e5 Nf3
          f6@x {La défense Damiano : une erreur. Ce pion affaiblit le roi noir et ne défend pas vraiment e5.}
          Nxe5 {On donne le cavalier ! S’ils le prennent, la colonne et la diagonale vers leur roi s’ouvrent.}
          fxe5@3 {Les Noirs acceptent : c’est ce qui se joue le plus, et c’est mauvais pour eux.}
          Qh5+ {Échec : le roi noir est tout nu.}
          g6 {Le coup qui pare l’échec en perdant le moins.}
          Qxe5+ {Échec, et ta dame attaque en même temps la tour h8.}
          Qe7
          Qxh8 {Tu as gagné la tour, avec un pion de plus.}`,
      },
      {
        name: 'Piège Damiano : 3...De7',
        moves: `e4 e5 Nf3 f6 Nxe5
          Qe7@2 {La meilleure défense : la dame attaque ton cavalier.}
          Nf3 {Le cavalier rentre au bercail.}
          Qxe4+
          Be2 {Les Noirs ont récupéré le pion, mais leur dame est exposée, leur roi affaibli par ...f6, et tu vas roquer et développer avec gain de temps.}`,
      },
    ],
  },

  /* ================================================================ Londres (Blancs) */
  {
    id: 'londres',
    name: 'Système de Londres',
    side: 'w',
    lineId: 'londres',
    blurb: 'Le même schéma contre presque tout (d4, Ff4, e3, Cf3, c3, Cbd2, Fd3), et les quelques coups précis à connaître contre ...c5, ...Db6 et le gambit Englund.',
    lines: [
      {
        name: 'La ligne principale',
        moves: `d4 {Le pion prend le centre.}
          d5@3 {Les Noirs bloquent ton pion.}
          Bf4 {Le système de Londres : le fou sort avant e3, pour ne pas rester enfermé derrière tes pions.}
          Nf6@3 {Le cavalier se développe.}
          e3 {Ouvre la diagonale du fou f1 et soutient d4.}
          e6@3 {Les Noirs ouvrent leur fou f8.}
          Nf3
          c5@3 {Les Noirs attaquent d4, comme presque toujours.}
          c3 {Soutient d4 : ta chaîne de pions c3-d4-e3 est un vrai roc.}
          Nc6
          Nbd2 {Le cavalier va en d2, pas en c3 (la case du pion). De d2, il garde e4 et pourra sauter en f3 ou e5.}
          Bd6 {Les Noirs proposent l’échange des fous.}
          Bg3 {On garde son fou : si les Noirs prennent en g3, tu reprends hxg3 et ta tour h1 gagne une colonne ouverte.}
          O-O
          Bd3 {Le fou vise h7. Le plan ensuite : roque, De2, Ce5, et souvent une attaque sur le roi.}`,
      },
      {
        name: 'Si 4...Fd6',
        moves: `d4 d5 Bf4 Nf6 e3 e6 Nf3
          Bd6@2 {Les Noirs proposent tout de suite l’échange des fous.}
          Bg3 {Toujours la même réponse : Fg3, et hxg3 si les Noirs prennent.}
          O-O Bd3 c5 c3 Nc6
          Nbd2 {Tu retrouves ton schéma habituel.}`,
      },
      {
        name: 'Si 3...c5',
        moves: `d4 d5 Bf4 Nf6 e3
          c5@2 {Les Noirs attaquent d4 avant de jouer ...e6.}
          c3 {Toujours c3 contre ...c5 : d4 reste solide.}
          Nc6@3
          Nd2 {On développe ce cavalier d’abord : il garde e4 et c4.}
          e6 Ngf3 Bd6 Bg3 O-O
          Bd3 {Le schéma complet est en place.}`,
      },
      {
        name: 'Si 3...c5 et 4...Db6',
        moves: `d4 d5 Bf4 Nf6 e3 c5 c3
          Qb6@1 {La dame attaque b2, que ton fou f4 ne défend plus.}
          Qb3 {On propose l’échange des dames : si ...Dxb3, axb3 et ta tour a1 gagne une colonne ouverte.}
          c4 {Les Noirs chassent ta dame.}
          Qc2
          Bf5@x {Ça a l’air de gagner du temps en attaquant ta dame… mais ce fou n’est défendu par rien !}
          Qxf5 {Tu prends le fou gratuitement. Toujours vérifier si la pièce qui t’attaque est défendue.}`,
      },
      {
        name: 'Si 3...Ff5',
        moves: `d4 d5 Bf4 Nf6 e3
          Bf5@1 {Les Noirs sortent leur fou avant ...e6.}
          Bd3 {On propose l’échange de ce fou, la meilleure pièce des Noirs.}
          Bxd3
          Qxd3 {Ta dame est bien placée et tu continues ton schéma.}
          e6 Nf3 c5 c3 Nc6
          Nbd2 {Même schéma que d’habitude.}`,
      },
      {
        name: 'Si 2...c5 et 4...Db6',
        moves: `d4 d5 Bf4
          c5@2 {Le coup le plus dangereux : les Noirs attaquent d4 avant même de sortir leur cavalier.}
          e3 {Calme : on soutient d4.}
          Nc6
          c3 {La chaîne de pions est en place.}
          Qb6@2 {Attaque b2.}
          Qb3 {On propose l’échange des dames.}
          c4 Qc2 Nf6 Nd2
          Bf5@x {Le fou attaque ta dame, mais il n’est défendu par rien.}
          Qxf5 {Tu gagnes une pièce : la diagonale c2-f5 est ouverte.}`,
      },
      {
        name: 'Si 2...c5 et 4...Cf6',
        moves: `d4 d5 Bf4 c5 e3 Nc6 c3
          Nf6@3 {Les Noirs développent sans attaquer b2.}
          Nd2 e6 Ngf3 Bd6 Bg3 O-O
          Bd3 {Le schéma habituel est en place.}`,
      },
      {
        name: 'Contre 1...Cf6 et 2...g6',
        moves: `d4
          Nf6@2 {Les Noirs développent sans montrer leurs plans.}
          Bf4 {Toujours le même schéma.}
          g6@2 {Les Noirs préparent ...Fg7 (une structure d’est-indienne).}
          e3 Bg7 Nf3 O-O
          Be2 {Contre ...g6, le fou se place modestement en e2 : il ne visera rien en d3.}
          d6
          h3 {Une case de retraite pour ton fou f4, et les ...Cg4 ou ...Fg4 deviennent impossibles.}
          c5 c3 Nc6
          O-O {Roque : ta position est solide et tu joueras ensuite Cbd2 et Dc2.}`,
      },
      {
        name: 'Contre 1...Cf6 et 2...e6',
        moves: `d4 Nf6 Bf4
          e6@2 {Les Noirs ouvrent leur fou f8.}
          e3 c5 c3 d5 Nd2 Nc6 Ngf3 Bd6 Bg3 O-O
          Bd3 {Le schéma habituel.}`,
      },
      {
        name: 'Contre 1...Cf6 et 2...d5',
        moves: `d4 Nf6 Bf4
          d5@3 {On revient dans les lignes de 1...d5.}
          e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O
          Bd3 {La même position que dans la ligne principale.}`,
      },
      {
        name: 'Piège : le gambit Englund',
        moves: `d4
          e5@x {Le gambit Englund : un piège très joué en ligne.}
          dxe5 {On prend le pion.}
          Nc6
          Nf3 {Défend e5.}
          Qe7 {La dame attaque e5 et prépare ...Db4+.}
          Bf4 {Défend e5 encore une fois.}
          Qb4+ {Échec, et la dame vise b2.}
          Bd2 {On pare l’échec.}
          Qxb2
          Nc3 {Surtout pas Fc3?? qui perd après ...Fb4 ! Avec Cc3, tu développes et tu menaces Tb1, qui piège presque la dame noire.}`,
      },
    ],
  },

  /* ================================================================ 1...e5 (Noirs) */
  {
    id: 'noirs-e5',
    name: '1...e5 contre 1.e4',
    side: 'b',
    lineId: 'noirs-e5',
    blurb: 'Ton répertoire avec les Noirs contre 1.e4 : 1...e5, puis la bonne réponse à tout ce que jouent les Blancs (italienne, espagnole, écossaise, sortie de dame, gambits…).',
    lines: [
      {
        name: 'Italienne : la ligne principale',
        moves: `e4 {Les Blancs commencent par 1.e4.}
          e5 {Tu prends ta part du centre et tu libères ton fou f8 et ta dame.}
          Nf3@3 {Le cavalier attaque e5.}
          Nc6 {Défend e5 en développant.}
          Bc4@3 {La partie italienne : le fou blanc vise f7.}
          Bc5 {Ton fou vise f2, et tu peux roquer vite.}
          c3@3 {Les Blancs préparent d4.}
          Nf6 {Attaque e4.}
          d3@3 {La version calme : les Blancs défendent e4.}
          d6 {Soutient e5 et libère ton fou c8.}
          O-O O-O Re1
          a6 {Prépare ...Fa7 : ton fou ne pourra plus être chassé par d4 ou b4.}
          Bb3
          Ba7 {Le fou reste braqué sur f2, à l’abri. Ensuite : ...Ce7-g6 ou ...Fe6.}`,
      },
      {
        name: 'Italienne : 5.d4',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6
          d4@2 {Les Blancs attaquent le centre tout de suite.}
          exd4 {On prend.}
          cxd4@3
          Bb4+ {Ton fou était attaqué par le pion d4 : il recule avec échec.}
          Bd2
          Bxd2+ {On échange : moins de pièces, moins de dangers.}
          Nbxd2
          d5 {Le coup clé ! Tu frappes le centre : après exd5 Cxd5, tes pièces sont très actives et le pion d4 est isolé.}`,
      },
      {
        name: 'Italienne : 5.d4 exd4 6.e5',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4
          e5@1 {Ton cavalier f6 est attaqué.}
          d5 {Contre-attaque ! Au lieu de reculer, tu attaques le fou c4.}
          Bb5
          Ne4 {Le cavalier saute au centre, où il est très fort.}
          cxd4
          Bb4+ {Échec : ton fou se met à l’abri avec gain de temps.}`,
      },
      {
        name: 'Italienne : 4.O-O',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5
          O-O@2 {Les Blancs roquent tout de suite.}
          Nf6 d3 d6 c3 O-O Re1 a6 Bb3
          Ba7 {La même position que dans la ligne principale.}`,
      },
      {
        name: 'Italienne : 4.Cc3',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5
          Nc3@1 {Les Blancs développent leur cavalier.}
          Nf6 d3 d6
          Bg5 {Le fou cloue ton cavalier.}
          h6 {On demande au fou de choisir.}
          Bxf6
          Qxf6 {La dame reprend : tu as la paire de fous.}
          Nd5 {Le cavalier attaque ta dame et c7.}
          Qd8 {La dame rentre ; ...Ce7 chassera ensuite le cavalier d5.}`,
      },
      {
        name: 'Gambit Evans : 4.b4',
        moves: `e4 e5 Nf3 Nc6 Bc4 Bc5
          b4@1 {Le gambit Evans : les Blancs donnent un pion pour jouer c3 et d4 avec gain de temps.}
          Bxb4 {On prend le pion.}
          c3
          Ba5 {Le fou recule mais garde un œil sur c3.}
          d4
          d6 {Solide : tu soutiens e5.}
          Qb3 {La dame vise f7 avec le fou.}
          Qd7 {Défend f7.}
          dxe5
          Bb6 {Le fou se met à l’abri. Tu as toujours ton pion de plus.}`,
      },
      {
        name: 'Espagnole : 3.Fb5',
        moves: `e4 e5 Nf3 Nc6
          Bb5@2 {La partie espagnole : le fou attaque le cavalier qui défend e5.}
          a6 {On demande tout de suite au fou ce qu’il compte faire.}
          Ba4@3 {Le fou recule.}
          Nf6 {Attaque e4.}
          O-O
          Be7 {On prépare le roque.}
          Re1
          b5 {Chasse le fou de la diagonale a4-e8.}
          Bb3
          d6 {Soutient e5.}
          c3
          O-O {Ton roi est à l’abri et ton jeu est très sain.}`,
      },
      {
        name: 'Espagnole : 4.Fxc6',
        moves: `e4 e5 Nf3 Nc6 Bb5 a6
          Bxc6@2 {Les Blancs échangent le fou contre ton cavalier.}
          dxc6 {Reprends vers le centre : ta dame et ton fou c8 ont la voie libre.}
          O-O
          f6 {Défend e5 solidement.}
          d4
          exd4
          Nxd4
          c5 {Chasse le cavalier.}
          Nb3
          Qxd1 {On échange les dames : en finale, ta paire de fous compense tes pions doublés.}`,
      },
      {
        name: 'Écossaise : 3.d4',
        moves: `e4 e5 Nf3 Nc6
          d4@2 {La partie écossaise : les Blancs ouvrent le centre tout de suite.}
          exd4 {On prend.}
          Nxd4@3
          Bc5 {Attaque le cavalier d4.}
          Be3
          Qf6 {Encore une pièce qui attaque d4.}
          c3
          Nge7 {On développe sans gêner la dame.}
          Bc4
          Ne5 {Le cavalier attaque le fou c4 et vise f3 et d3.}
          Be2
          Qg6 {La dame attaque g2 et e4 : tu as beaucoup d’activité.}`,
      },
      {
        name: 'Gambit écossais : 4.Fc4',
        moves: `e4 e5 Nf3 Nc6 d4 exd4
          Bc4@1 {Le gambit écossais : les Blancs laissent le pion pour développer.}
          Nf6 {Attaque e4.}
          e5
          d5 {Contre-attaque : tu attaques le fou c4.}
          Bb5
          Ne4 {Le cavalier saute au centre.}
          Nxd4
          Bd7 {Défait le clouage.}
          Bxc6
          bxc6 {Reprends : ta position est saine et active.}`,
      },
      {
        name: 'Quatre cavaliers : 3.Cc3',
        moves: `e4 e5 Nf3 Nc6
          Nc3@1 {Les Blancs développent leur deuxième cavalier.}
          Nf6
          d4
          exd4
          Nxd4
          Bb4 {Cloue le cavalier c3 et met la pression sur e4.}
          Nxc6
          bxc6 {Reprends vers le centre.}
          Bd3
          d5 {Frappe le centre.}
          exd5
          cxd5 {Tu as un beau centre de pions.}`,
      },
      {
        name: 'Sortie de dame : 2.Dh5',
        moves: `e4 e5
          Qh5@2 {La sortie de dame : elle attaque e5 et vise f7. Très fréquent à ton niveau.}
          Nc6 {Défend e5. Surtout pas ...Cf6?? qui laisse prendre e5 avec échec.}
          Bc4 {Les Blancs menacent Dxf7 mat !}
          g6 {Coupe la diagonale de la dame vers f7 : le mat est paré.}
          Qf3 {Encore une menace sur f7 (dame + fou).}
          Nf6 {Bloque la dame et défend tout.}
          Ne2@3
          Bg7 {Le fou se développe.}
          Nbc3
          d6
          d3
          O-O {Tu es bien développé et ton roi est à l’abri : la dame blanche a perdu son temps.}`,
      },
      {
        name: 'Sortie de dame : 5.g4',
        moves: `e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6
          g4@x {Les Blancs veulent chasser ton cavalier avec g5.}
          Nd4 {Le cavalier attaque la dame et menace ...Cxc2+ (fourchette roi-tour).}
          Qd1
          d5 {Frappe au centre : tu prends l’initiative.}`,
      },
      {
        name: 'Partie du fou : 2.Fc4',
        moves: `e4 e5
          Bc4@1 {Les Blancs sortent le fou tout de suite.}
          Nf6 {Attaque e4.}
          d3
          c6 {Prépare ...d5 pour prendre le centre.}
          Nf3
          d5 {Le centre est à toi.}
          Bb3
          Bd6 {Défend e5 et prépare le roque.}`,
      },
      {
        name: 'Viennoise : 2.Cc3',
        moves: `e4 e5
          Nc3@1 {La partie viennoise.}
          Nf6
          f4 {Le gambit viennois.}
          d5 {Le bon coup : on frappe au centre.}
          fxe5
          Nxe4 {Le cavalier s’installe en e4.}
          Nf3
          Be7
          d4
          O-O
          Bd3
          f5 {Soutient le cavalier e4.}
          exf6
          Bxf6 {Ton fou est actif et tes pièces bien placées.}`,
      },
      {
        name: 'Gambit du roi : 2.f4',
        moves: `e4 e5
          f4@1 {Le gambit du roi.}
          exf4 {On prend le pion.}
          Nf3
          d5 {Contre-attaque au centre.}
          exd5
          Nf6
          Bc4
          Nxd5
          O-O
          Be7
          d4
          O-O {Tu es développé et ton roi est en sécurité.}`,
      },
      {
        name: 'Gambit danois : 2.d4 exd4 3.c3',
        moves: `e4 e5
          d4@1 {Les Blancs ouvrent le centre.}
          exd4
          c3@1 {Le gambit danois.}
          d5 {Le refus le plus simple : tu frappes au centre.}
          exd5
          Qxd5
          cxd4
          Nc6 {Attaque d4.}
          Nf3
          Bg4 {Cloue le cavalier.}
          Be2
          Bb4+
          Nc3
          Bxf3 {Tu élimines un défenseur de d4.}`,
      },
      {
        name: 'Partie du centre : 3.Dxd4',
        moves: `e4 e5 d4 exd4
          Qxd4@2 {La dame reprend au centre.}
          Nc6 {Tu développes en attaquant la dame.}
          Qe3
          Nf6
          Nc3
          Bb4
          Bd2
          O-O
          O-O-O
          Re8 {Toutes tes pièces visent e4 : tu es très bien.}`,
      },
    ],
  },

  /* ================================================================ Gambit Dame refusé (Noirs) */
  {
    id: 'gdr',
    name: 'Gambit Dame refusé contre 1.d4',
    side: 'b',
    lineId: 'gambit-dame-refuse',
    blurb: 'Ton répertoire avec les Noirs contre 1.d4 : 1...d5, le Gambit Dame refusé contre 2.c4, et des réponses précises au système de Londres et au Colle.',
    lines: [
      {
        name: 'La ligne principale',
        moves: `d4 {Les Blancs commencent par 1.d4.}
          d5 {Tu prends ta part du centre et tu empêches e4.}
          c4@3 {Le gambit Dame : les Blancs attaquent ton pion d5.}
          e6 {Le Gambit Dame refusé : tu soutiens d5 avec un pion. Solide comme un roc.}
          Nc3@3
          Nf6
          Bg5@3 {Le fou cloue ton cavalier.}
          Be7 {Le fou défait le clouage.}
          e3
          O-O
          Nf3
          h6 {On demande au fou de choisir.}
          Bh4
          b6 {Prépare ...Fb7 : ton fou c8, souvent enfermé dans cette ouverture, sortira par b7.}
          Rc1
          Bb7 {Tout est développé. Plus tard, ...c5 libérera ton jeu.}`,
      },
      {
        name: 'Variante d’échange : 4.cxd5',
        moves: `d4 d5 c4 e6 Nc3 Nf6
          cxd5@2 {Les Blancs échangent au centre.}
          exd5 {Reprends avec le pion : ta structure reste solide et ton fou c8 respire.}
          Bg5 Be7 e3 O-O Bd3
          Nbd7 {Le cavalier se développe et défend f6.}
          Nf3
          Re8 {La tour sur la colonne e ouverte, et ...Cf8 pourra défendre le roi.}`,
      },
      {
        name: 'Si 4.Cf3 et 5.Ff4',
        moves: `d4 d5 c4 e6 Nc3 Nf6
          Nf3@2
          Be7
          Bf4 {Le fou se développe en f4.}
          O-O
          e3
          c5 {Le coup libérateur : tu attaques d4.}
          dxc5
          Bxc5 {Tu reprends avec un fou actif.}
          a3
          Nc6 {Toutes tes pièces sont sorties.}`,
      },
      {
        name: 'Si 3.Cf3 et 4.e3',
        moves: `d4 d5 c4 e6
          Nf3@2
          Nf6
          e3 {Le fou c1 reste enfermé : c’est une version calme.}
          Be7
          Nc3
          O-O
          Bd3
          dxc4 {Tu prends en c4 quand le fou blanc a déjà bougé : il perd un temps à reprendre.}
          Bxc4
          c5 {Le coup libérateur.}
          O-O
          a6 {Prépare ...b5 et ...Fb7.}`,
      },
      {
        name: 'Échange direct : 3.cxd5',
        moves: `d4 d5 c4 e6
          cxd5@1
          exd5 {Reprends avec le pion.}
          Nc3 Nf6 Bg5 Be7 e3 O-O Bd3 Nbd7 Nf3
          Re8 {La même position que dans la variante d’échange.}`,
      },
      {
        name: 'Londres : 2.Ff4',
        moves: `d4 d5
          Bf4@2 {Le système de Londres.}
          c5 {Frappe d4 tout de suite : c’est la réponse la plus active au Londres.}
          e3@3
          Nc6
          c3@3
          Qb6 {Attaque b2, que le fou f4 a abandonné.}
          Qb3
          c4 {Chasse la dame et gagne de l’espace à l’aile dame.}
          Qc2
          Nf6
          Nd2
          Nh5 {Attaque le fou f4. Attention : ici ...Ff5? perdrait le fou après Dxf5 !}
          Ne2
          Nxf4 {Tu prends le fou de Londres, la meilleure pièce blanche : tu as la paire de fous et plus d’espace.}`,
      },
      {
        name: 'Londres : 4.Cf3',
        moves: `d4 d5 Bf4 c5 e3 Nc6
          Nf3@2
          Nf6
          c3
          Qb6 {Toujours la même idée : la pression sur b2.}
          Qb3
          c4
          Qc2
          Bf5
          Qc1
          e6`,
      },
      {
        name: 'Londres : 3.dxc5',
        moves: `d4 d5 Bf4 c5
          dxc5@1 {Les Blancs prennent le pion.}
          e6 {Tu récupéreras le pion avec ton fou.}
          e3
          Bxc5 {Le pion est récupéré, et ton fou est actif.}
          Nf3
          Nc6
          Bd3
          Nf6`,
      },
      {
        name: 'Londres par 2.Cf3',
        moves: `d4 d5
          Nf3@2
          Nf6
          Bf4@3
          c5
          e3
          Nc6
          c3
          Qb6
          Qb3
          c4
          Qc2
          Bf5
          Qc1
          e6 {Le même plan que contre 2.Ff4.}`,
      },
      {
        name: 'Système Colle : 3.e3',
        moves: `d4 d5 Nf3 Nf6
          e3@2 {Le système Colle : les Blancs préparent Fd3 et un jour e4.}
          e6
          Bd3
          c5 {Attaque d4.}
          b3
          Nc6
          O-O
          Bd6
          Bb2
          O-O
          Nbd2
          b6 {Ton fou sortira en b7 : tu es bien développé.}`,
      },
      {
        name: 'Gambit Dame par 3.c4',
        moves: `d4 d5 Nf3 Nf6
          c4@1
          e6 {Comme contre 2.c4.}
          Nc3
          Be7
          Bf4
          O-O
          e3
          c5
          dxc5
          Bxc5`,
      },
      {
        name: 'Stonewall : 2.e3',
        moves: `d4 d5
          e3@1
          Nf6
          Bd3
          c5
          c3
          Nc6
          f4 {Le Stonewall : les Blancs visent e5.}
          Bg4 {Ton fou sort avant ...e6.}
          Nf3
          e6
          O-O
          Bd6
          Nbd2
          O-O`,
      },
    ],
  },

  /* ================================================================ Gambit Dame (Blancs) */
  {
    id: 'gambit-dame',
    name: 'Gambit Dame (accepté et refusé)',
    side: 'w',
    lineId: 'gambit-dame',
    blurb: 'Ton répertoire avec 1.d4 d5 2.c4 : contre le Gambit Dame refusé (variante d’échange et attaque de minorité), contre le Gambit Dame accepté (e3 et Fxc4), contre la slave, et les pièges à connaître.',
    lines: [
      {
        name: 'Refusé : la ligne principale',
        moves: `d4 {Le pion prend le centre.}
          d5@3 {Les Noirs bloquent ton pion.}
          c4 {Le Gambit Dame : tu proposes le pion c4 pour détourner le pion d5 du centre. Ce n’est pas un vrai gambit : si les Noirs le prennent, tu le récupères presque toujours.}
          e6@3 {Le Gambit Dame refusé, le plus joué : les Noirs soutiennent d5 avec un pion.}
          Nc3 {Une pièce de plus sur d5.}
          Nf6@3 {Le cavalier défend d5.}
          cxd5 {La variante d’échange : tu fixes la structure de pions. Ton plan est simple et sera toujours le même.}
          exd5@3 {Les Noirs reprennent avec le pion.}
          Bg5 {Le fou cloue le cavalier f6, un défenseur de d5.}
          Be7@3 {Le fou défait le clouage.}
          e3 {Ouvre la route au fou f1.}
          O-O
          Bd3 {Le fou vise h7, le point faible du roque noir.}
          Nbd7@2
          Qc2 {La dame renforce la diagonale vers h7. Ensuite : Cge2 ou Cf3, roque, puis l’attaque de minorité b4-b5 pour affaiblir les pions noirs de l’aile dame.}`,
      },
      {
        name: 'Refusé : 7...c6',
        moves: `d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3
          c6@2 {Les Noirs consolident d5.}
          Qc2 {Même idée : la dame et le fou visent h7. Plus tard, b4-b5 contre le pion c6.}`,
      },
      {
        name: 'Refusé : 5...c6 et 6...Ff5',
        moves: `d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5
          c6@2 {Les Noirs veulent sortir leur fou c8 en f5.}
          e3
          Bf5 {Ça a l’air actif, mais le fou va se faire attaquer.}
          Qf3 {Attaque le fou f5 et met la pression sur f6 et d5.}
          Bg6
          Bxf6 {Tu prends le cavalier : après ...Dxf6 Dxf6 gxf6, les pions noirs sont abîmés.}`,
      },
      {
        name: 'Refusé : 4...Cxd5',
        moves: `d4 d5 c4 e6 Nc3 Nf6 cxd5
          Nxd5@1 {Les Noirs reprennent avec le cavalier.}
          e4 {Le cavalier s’en va : tu prends tout le centre avec gain de temps.}
          Nxc3
          bxc3 {Ton centre de pions c3-d4-e4 est superbe.}
          c5 {Les Noirs attaquent ce centre.}
          Nf3
          cxd4
          cxd4 {Tu gardes deux pions au centre. Si ...Fb4+, réponds Fd2.}`,
      },
      {
        name: 'Refusé : 3...Fe7',
        moves: `d4 d5 c4 e6 Nc3
          Be7@1 {Les Noirs développent le fou avant le cavalier.}
          Nf3
          Nf6
          Bf4 {Le fou se développe en f4, sur une belle diagonale.}
          O-O
          e3
          c5 {Les Noirs libèrent leur jeu.}
          dxc5
          Bxc5
          a3 {Prépare b4 avec gain de temps sur le fou, et garde le contrôle de b4.}`,
      },
      {
        name: 'Accepté : 2...dxc4 3...Cf6',
        moves: `d4 d5 c4
          dxc4@2 {Le Gambit Dame accepté : les Noirs prennent le pion.}
          e3 {Le plus simple : tu ouvres la diagonale de ton fou f1 pour reprendre en c4.}
          Nf6@3
          Bxc4 {Pion récupéré, et ton fou est actif.}
          e6
          Nf3
          c5 {Les Noirs attaquent ton centre.}
          O-O
          a6 {Prépare ...b5 pour chasser ton fou.}
          a4 {Empêche ...b5 : ton fou reste tranquille en c4.}
          Nc6
          Qe2 {La dame se développe et prépare Td1 face à la dame noire.}`,
      },
      {
        name: 'Accepté : 3...e5',
        moves: `d4 d5 c4 dxc4 e3
          e5@2 {Les Noirs contre-attaquent tout de suite au centre.}
          Bxc4 {Tu récupères ton pion.}
          exd4
          exd4 {Tu as un pion isolé en d4, mais tes pièces vont être très actives.}
          Bb4+
          Nc3
          Nf6
          Nf3
          O-O
          O-O {Ton roi est à l’abri et tes pièces sont actives.}`,
      },
      {
        name: 'Piège : 3...b5',
        moves: `d4 d5 c4 dxc4 e3
          b5@x {L’erreur classique : les Noirs veulent garder le pion de plus.}
          a4 {On attaque la chaîne de pions.}
          c6 {Les Noirs défendent b5.}
          axb5
          cxb5
          Qf3 {Fourchette ! La dame attaque la tour a8 par la grande diagonale, et le cavalier b8 ne peut pas tout couvrir : tu gagnes la tour ou une pièce.}`,
      },
      {
        name: 'Slave : 4...dxc4',
        moves: `d4 d5 c4
          c6@2 {La défense slave : les Noirs soutiennent d5 sans enfermer leur fou c8.}
          Nf3
          Nf6@3
          Nc3
          dxc4@2 {Les Noirs prennent le pion et vont essayer de le garder avec ...b5.}
          a4 {Empêche ...b5 : tu vas récupérer le pion.}
          Bf5
          e3
          e6
          Bxc4 {Pion récupéré.}
          Bb4
          O-O {Roque : prochaine étape, De2 puis e4 pour prendre le centre.}`,
      },
      {
        name: 'Slave : 4...e6',
        moves: `d4 d5 c4 c6 Nf3 Nf6 Nc3
          e6@2 {La semi-slave : les Noirs sont très solides.}
          e3
          Nbd7
          Qc2 {La dame prépare e4 et vise h7.}
          Bd6
          Bd3
          O-O
          O-O {Tout est développé : ensuite, e4 pour ouvrir le centre.}`,
      },
      {
        name: 'Slave : 3...Ff5',
        moves: `d4 d5 c4 c6 Nf3
          Bf5@1 {Le fou sort tout de suite, mais il laisse b7 sans défense.}
          cxd5
          cxd5
          Qb3 {La dame attaque le pion b7, que le fou f5 ne défend plus. Les Noirs doivent perdre du temps à le protéger.}`,
      },
      {
        name: 'Si 2...Cf6',
        moves: `d4 d5 c4
          Nf6@1 {Les Noirs laissent leur pion d5 sans soutien.}
          cxd5 {On prend.}
          Nxd5
          e4 {Le cavalier doit reculer : tu prends tout le centre.}
          Nf6
          Nc3 {Ton centre est solide et tu développes vite.}`,
      },
      {
        name: 'Piège : le contre-gambit Albin',
        moves: `d4 d5 c4
          e5@x {Le contre-gambit Albin : un gambit piégeux pour les Noirs.}
          dxe5 {On prend.}
          d4 {Le pion gêne tes pièces.}
          Nf3 {Le bon coup. Surtout pas e3?? : après ...Fb4+ Fd2 dxe3!, si Fxb4?? exf2+ Re2 fxg1=C+ !, les Noirs gagnent.}
          Nc6
          g3 {Le fou ira en g2, où il sera très fort.}
          Be6
          Nbd2 {Le cavalier attaque le pion d4 et soutient c4.}
          Qd7
          Bg2
          O-O-O
          O-O {Tu as un pion de plus et ton roi est à l’abri.}`,
      },
    ],
  },
]

export const TREES: BuiltTree[] = TREE_DEFS.map(buildTree)

export function findTree(id: string): BuiltTree | undefined {
  return TREES.find((t) => t.def.id === id)
}

export function treeOfLine(lineId: string): BuiltTree | undefined {
  return TREES.find((t) => t.def.lineId === lineId)
}
