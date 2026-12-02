import { Chess } from 'chess.js'
import type { Course, Lesson } from './types'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/**
 * « Objectif 1500 »: lessons for players rated about 600 to 1500.
 * Every challenge is checked by src/learn/content.test.ts
 * (legal moves, and with ENGINE=1, that Stockfish agrees with the answer).
 */
export const COURSES: Course[] = [
  {
    id: 'methode',
    title: 'La méthode anti-gaffes',
    level: 'Intermédiaire',
    tone: 'amber',
    blurb: 'La façon de réfléchir qui fait passer de 800 à 1500 : les coups forçants, le compte des échanges et les menaces adverses.',
    lessons: [
      {
        id: 'met-ccm',
        title: 'Échecs, captures, menaces',
        summary: 'Regarder d’abord les coups forçants.',
        practice: 'mix',
        steps: [
          {
            fen: 'rn1qk2r/ppp2ppp/8/8/7b/2N5/PP3PPP/R1BQ1RK1 w kq - 0 1',
            say: 'À partir de 1000, presque toutes les parties se décident sur une tactique. Le réflexe des bons joueurs : avant chaque coup, passer en revue les **échecs**, les **captures** et les **menaces**, les leurs puis ceux de l’adversaire.',
          },
          {
            say: 'Commence par les échecs : l’un d’eux attaque aussi une pièce noire non défendue. Lequel ?',
            line: ['Qa4+', 'Nc6', 'Qxh4'],
            hint: 'Cherche une diagonale qui passe par le roi e8, et une rangée qui mène au fou h4.',
            win: 'Da4+ : échec au roi, et la dame vise le fou h4 sur la 4e rangée. Les Noirs parent l’échec, tu prends le fou.',
          },
          {
            fen: 'r1b2rk1/p1p2ppp/1p6/6N1/8/8/PP2QPPP/6K1 w - - 0 1',
            say: 'Pas d’échec utile ici ? Cherche une **menace double** : un coup qui crée deux menaces à la fois.',
            line: ['Qe4'],
            hint: 'Ta dame peut viser h7 (avec le cavalier g5) et la tour a8 en même temps.',
            win: 'De4 menace Dxh7 mat et Dxa8 : les Noirs ne peuvent pas parer les deux.',
          },
          {
            say: 'Retiens l’ordre : échecs, captures, menaces. Et fais-le aussi pour ton adversaire avant de jouer : « qu’est-ce qu’il pourrait me faire au prochain coup ? »',
          },
        ],
      },
      {
        id: 'met-compter',
        title: 'Compter les échanges',
        summary: 'Prendre avec la bonne pièce.',
        practice: 'hangingPiece',
        steps: [
          {
            fen: '6k1/pp3ppp/8/2p1p3/3nP3/2P2N2/PP3PPP/6K1 w - - 0 1',
            say: 'Une pièce attaquée plus de fois qu’elle n’est défendue peut tomber. Mais l’ordre compte : **prends d’abord avec la pièce la moins chère**.',
          },
          {
            say: 'Le cavalier d4 est défendu deux fois (par c5 et e5) et attaqué deux fois. Avec quoi faut-il le prendre ?',
            line: ['cxd4'],
            hint: 'Un pion vaut moins qu’un cavalier.',
            win: 'cxd4 : un pion contre un cavalier. Avec Cxd4, tu n’aurais fait qu’échanger cavalier contre cavalier.',
          },
          {
            say: 'Avant chaque échange, compte : combien d’attaquants, combien de défenseurs, et que vaut chaque pièce qui entre dans la danse ? Une prise « gratuite » qui ne l’est pas coûte souvent la partie.',
          },
        ],
      },
      {
        id: 'met-menace',
        title: 'La menace de l’adversaire',
        summary: 'Que veut-il ? Qu’est-ce qui est en prise ?',
        side: 'b',
        practice: 'defensiveMove',
        steps: [
          {
            fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
            arrows: [
              ['g5', 'f7', 'threat'],
              ['c4', 'f7', 'threat'],
            ],
            say: 'Après chaque coup adverse, une question : **qu’est-ce qu’il menace ?** Ici, 4.Cg5 attaque f7 deux fois (cavalier et fou) : Cxf7 attaquerait ta dame et ta tour.',
          },
          {
            say: 'Tu as les Noirs. Pare la menace de la façon la plus active.',
            line: ['d5'],
            hint: 'Coupe la diagonale du fou c4 en frappant au centre.',
            win: '4...d5 ! bouche la diagonale du fou et attaque le centre. Après 5.exd5, joue Ca5 (voir la leçon sur le foie frit).',
          },
          {
            fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
            say: 'Ici aussi, 4.Cg5 menace Cxf7. Mais avant de défendre, regarde ce qui est **en prise**.',
            line: ['Qxg5'],
            hint: 'Le cavalier g5 est-il défendu ?',
            win: 'Dxg5 ! Le cavalier n’était défendu par rien. Une menace, ça se vérifie avant de la subir.',
          },
          {
            say: 'La routine à chaque coup : 1) que menace-t-il ? 2) qu’est-ce qui est en prise, chez lui et chez moi ? 3) seulement ensuite, mon plan.',
          },
        ],
      },
    ],
  },
  {
    id: 'tactique',
    title: 'La tactique',
    level: 'Intermédiaire',
    tone: 'blue',
    blurb: 'Fourchette, clouage, enfilade, découverte, élimination du défenseur : les coups qui gagnent du matériel.',
    lessons: [
      {
        id: 'tac-fourchette',
        title: 'La fourchette',
        summary: 'Attaquer deux cibles à la fois.',
        practice: 'fork',
        steps: [
          {
            fen: '6k1/5ppp/2q5/3N4/8/8/5PPP/6K1 w - - 0 1',
            say: "Une **fourchette**, c'est une pièce qui attaque deux cibles à la fois : l'adversaire ne peut en sauver qu'une. Le cavalier est le spécialiste, car il attaque sans être attaqué en retour.",
          },
          {
            say: 'Trouve la fourchette royale : un échec qui attaque aussi la dame.',
            line: ['Ne7+', 'Kf8', 'Nxc6'],
            hint: 'Le cavalier peut sauter en e7.',
            win: 'Échec au roi, et la dame tombe au coup suivant.',
          },
          {
            fen: '6k1/5ppp/2n1n3/8/3P4/8/5PPP/6K1 w - - 0 1',
            say: 'Même un pion peut fourcheter ! Ton pion d4 est attaqué deux fois. Contre-attaque.',
            line: ['d5'],
            hint: 'Avance le pion attaqué : il visera c6 et e6.',
            win: "Le pion attaque les deux cavaliers : l'un des deux va tomber.",
          },
          {
            fen: '8/6pk/r3p3/8/8/8/5PPP/3Q2K1 w - - 0 1',
            say: "La dame aussi fait des fourchettes. Trouve l'échec qui attaque aussi la tour a6.",
            line: ['Qd3+', 'Kg8', 'Qxa6'],
            hint: 'Cherche une case de la dame qui voit à la fois h7 et a6.',
            win: 'La diagonale d3-h7 donne échec, la diagonale d3-a6 attaque la tour.',
          },
        ],
      },
      {
        id: 'tac-clouage',
        title: 'Le clouage',
        summary: 'La pièce qui ne peut plus bouger.',
        practice: 'pin',
        steps: [
          {
            fen: 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
            arrows: [['b5', 'e8', 'line']],
            say: "Le fou b5 **cloue** le cavalier c6 : s'il bougeait, le roi e8 serait en échec, c'est interdit. Une pièce clouée ne défend plus vraiment.",
          },
          {
            fen: '4k3/pp3ppp/2q5/8/8/2NB4/PP3PPP/6K1 w - - 0 1',
            say: 'Crée un clouage qui gagne la dame : place ton fou sur la même diagonale que la dame et le roi noirs.',
            line: ['Bb5', 'Qxb5', 'Nxb5'],
            hint: 'Le fou d3 peut aller en b5.',
            win: 'La dame était clouée devant son roi : elle a dû se sacrifier pour un fou.',
          },
          {
            fen: '4k3/ppp2ppp/2n5/1B6/3b4/5N2/PPP2PPP/6K1 w - - 0 1',
            say: 'Le cavalier c6 est cloué : il fait semblant de défendre le fou d4. Profites-en.',
            line: ['Nxd4'],
            alt: ['Bxc6+'],
            hint: "Le fou d4 n'a qu'un seul défenseur… qui ne peut pas bouger.",
            win: 'Cxd4 : le cavalier c6 ne peut pas reprendre, sinon son roi serait en échec.',
          },
        ],
      },
      {
        id: 'tac-enfilade',
        title: "L'enfilade",
        summary: 'Le clouage à l’envers.',
        practice: 'skewer',
        steps: [
          {
            fen: '8/8/8/8/2k3q1/8/6PP/R6K w - - 0 1',
            say: "L'**enfilade**, c'est le contraire du clouage : la pièce la plus précieuse est devant. Elle doit s'écarter, et on prend celle qui est derrière.",
          },
          {
            say: "Donne l'échec qui aligne le roi et la dame noirs.",
            line: ['Ra4+', 'Kc5', 'Rxg4'],
            hint: 'Le roi et la dame sont sur la 4e rangée.',
            win: "Le roi a dû s'écarter, et ta tour a pris la dame cachée derrière lui.",
          },
        ],
      },
      {
        id: 'tac-decouverte',
        title: "L'attaque à la découverte",
        summary: 'Une pièce bouge, une autre attaque.',
        practice: 'discoveredAttack',
        steps: [
          {
            fen: '7k/pp2qp1p/8/8/3N4/8/PB3PPP/6K1 w - - 0 1',
            arrows: [['b2', 'h8', 'threat']],
            say: "Le fou b2 vise le roi h8, mais ton cavalier d4 est dans le chemin. Si le cavalier bouge, il **découvre** un échec : les Noirs devront parer l'échec… et le cavalier sera libre d'attaquer autre chose.",
          },
          {
            say: 'Trouve le coup de cavalier qui donne échec à la découverte ET attaque la dame.',
            line: ['Nf5+', 'Kg8', 'Nxe7+'],
            alt: ['Nc6+'],
            hint: "Cherche une case d'où le cavalier attaque e7.",
            win: "Échec à la découverte : les Noirs parent l'échec, tu prends la dame.",
          },
        ],
      },
      {
        id: 'tac-defenseur',
        title: 'Éliminer le défenseur',
        summary: 'Prendre la pièce qui protège tout.',
        practice: 'capturingDefender',
        steps: [
          {
            fen: 'r2q1rk1/ppp2ppp/5n2/6BQ/8/3B4/PPP2PPP/5RK1 w - - 0 1',
            arrows: [
              ['h5', 'h7', 'threat'],
              ['d3', 'h7', 'threat'],
            ],
            say: 'Ta dame et ton fou visent h7, mais le cavalier f6 le défend (et attaque ta dame). Si ce défenseur disparaît, h7 tombe.',
          },
          {
            say: 'Élimine le défenseur, puis mate.',
            line: ['Bxf6', 'Qxf6', 'Qxh7#'],
            mate: true,
            hint: 'Ton fou g5 peut prendre le cavalier f6.',
            win: 'Sans le cavalier, plus personne ne protégeait h7.',
          },
        ],
      },
    ],
  },
  {
    id: 'tactique2',
    title: 'Tactique avancée',
    level: 'Avancé',
    tone: 'teal',
    blurb: 'Échec double, déviation, attraction, pièces piégées : les combinaisons qu’on rencontre entre 1000 et 1500.',
    lessons: [
      {
        id: 'ta-double',
        title: "L'échec double",
        summary: 'Deux échecs d’un coup : le roi doit fuir.',
        practice: 'doubleCheck',
        steps: [
          {
            fen: '6rk/pp3p1p/8/4N3/8/8/PB3PPP/6K1 w - - 0 1',
            arrows: [['b2', 'h8', 'line']],
            say: 'Un **échec double** : deux pièces donnent échec en même temps, en général grâce à une découverte. On ne peut ni prendre les deux, ni s’interposer : **le roi doit bouger**. S’il ne peut pas, c’est mat.',
          },
          {
            say: 'Le cavalier e5 masque le fou b2. Fais-le bouger en donnant échec : double échec, et mat.',
            line: ['Nxf7#'],
            mate: true,
            hint: 'Le cavalier peut donner échec en f7 ou en g6.',
            win: 'Échec du cavalier ET du fou : le roi n’a aucune case. Cg6 matait aussi.',
          },
          {
            fen: '3qkb1r/ppp2ppp/8/8/8/8/PPP1BPPP/4R1K1 w - - 0 1',
            say: 'Ta tour e1 vise le roi derrière ton fou. Trouve le coup de fou qui donne un échec double, et mat.',
            line: ['Bb5#'],
            mate: true,
            hint: 'Le fou doit lui aussi donner échec.',
            win: 'Fb5 mat : la tour e1 et le fou b5 donnent échec ensemble, et le roi est entouré de ses propres pièces.',
          },
        ],
      },
      {
        id: 'ta-deviation',
        title: 'La déviation',
        summary: 'Chasser le défenseur de son poste.',
        practice: 'deflection',
        steps: [
          {
            fen: 'rq3rk1/pbp2ppp/1p3n2/6N1/4P3/7Q/PPP2PPP/R1B2RK1 w - - 0 1',
            arrows: [
              ['h3', 'h7', 'threat'],
              ['g5', 'h7', 'threat'],
            ],
            say: 'Dévier, c’est obliger une pièce adverse à quitter son poste : elle protégeait quelque chose, et ce quelque chose tombe. Ici, le cavalier f6 est le seul défenseur de h7, que visent ta dame et ton cavalier.',
          },
          {
            say: 'Chasse le défenseur avec un pion.',
            line: ['e5', 'Nd5', 'Qxh7#'],
            mate: true,
            hint: 'Le pion e4 peut attaquer le cavalier f6.',
            win: 'Le cavalier est parti, h7 n’est plus défendu : mat. Le mieux pour les Noirs était de laisser le cavalier, mais ils perdent quand même une pièce.',
          },
          {
            say: 'Les cibles classiques d’une déviation : le défenseur d’une case de mat, celui d’une pièce, ou la pièce qui bouche une ligne. Une attaque de pion ou un échec suffit souvent à le faire bouger.',
          },
        ],
      },
      {
        id: 'ta-attraction',
        title: "L'attraction",
        summary: 'Attirer le roi sur la mauvaise case.',
        practice: 'attraction',
        steps: [
          {
            fen: '6k1/pp2p1pp/8/2q1N3/8/8/PP4PP/5R1K w - - 0 1',
            say: 'L’**attraction**, c’est le contraire de la déviation : on oblige une pièce adverse, souvent le roi, à venir sur une case où elle subira une fourchette, un clouage ou un mat. On le fait en général par un sacrifice.',
          },
          {
            say: 'Sacrifie ta tour pour attirer le roi noir en f8, puis fourchette.',
            line: ['Rf8+', 'Kxf8', 'Nd7+', 'Ke8', 'Nxc5'],
            hint: 'Après Tf8+ Rxf8, quelle case de cavalier attaque à la fois f8 et c5 ?',
            win: 'Le roi a été attiré en f8 : Cd7+ fourchette le roi et la dame. Une tour pour une dame, tu gagnes.',
          },
        ],
      },
      {
        id: 'ta-piegee',
        title: 'Les pièces piégées',
        summary: 'Une pièce sans case de fuite est perdue.',
        practice: 'trappedPiece',
        steps: [
          {
            fen: '6k1/1p3ppp/2p5/n7/8/3P4/PPP2PPP/6K1 w - - 0 1',
            say: 'Une pièce sans case de fuite est une pièce perdue. Les cavaliers au bord de l’échiquier et les fous qui vont chercher un pion loin de chez eux sont les premières victimes.',
          },
          {
            say: 'Le cavalier noir s’est aventuré en a5. Coupe-lui toutes les retraites.',
            line: ['b4'],
            hint: 'Un pion peut l’attaquer. Regarde ensuite ses cases de fuite : b3, c4…',
            win: 'b4 ! b3 et c4 sont tenus par tes pions, c6 et b7 sont occupés par les siens : le cavalier est perdu.',
          },
          {
            fen: '2k5/Bpp2ppp/4p3/8/8/8/PP3PPP/6K1 b - - 0 1',
            side: 'b',
            say: 'Avec les Noirs : le fou blanc vient de prendre le pion a7. Enferme-le.',
            line: ['b6'],
            hint: 'Un pion peut lui couper la seule sortie.',
            win: '…b6 ! Le fou ne peut plus sortir : tu le gagneras avec Rb7, ou il devra se sacrifier pour un pion.',
          },
        ],
      },
    ],
  },
  {
    id: 'attaque',
    title: 'Attaquer le roi',
    level: 'Intermédiaire',
    tone: 'red',
    blurb: 'Les mats et les sacrifices qui reviennent sans cesse : couloir, cavalier, diagonales et sacrifice grec.',
    lessons: [
      {
        id: 'att-couloir',
        title: 'Le couloir, en deux temps',
        summary: 'Éliminer ou dévier le défenseur de la dernière rangée.',
        practice: 'backRankMate',
        steps: [
          {
            fen: '3r2k1/2q2ppp/8/8/8/8/3R1PPP/3Q2K1 w - - 0 1',
            say: 'À 1500, le mat du couloir ne se donne plus en un coup : le défenseur de la dernière rangée doit d’abord être éliminé ou dévié, souvent par un sacrifice.',
          },
          {
            say: 'La tour d8 garde la dernière rangée. Élimine-la, et le mat suivra.',
            line: ['Rxd8+', 'Qxd8', 'Qxd8#'],
            hint: 'Commence par prendre en d8, avec échec.',
            win: 'La dame noire a dû reprendre, et ta dame a fini le travail sur la même case.',
          },
          {
            fen: '3r2k1/5ppp/5q2/8/8/3Q4/5PPP/3R2K1 w - - 0 1',
            say: 'Même idée, version sacrifice : ta dame et ta tour sont alignées sur la colonne d.',
            line: ['Qxd8+', 'Qxd8', 'Rxd8#'],
            hint: 'Donne ta dame en d8 : la dame noire doit la reprendre.',
            win: 'Dxd8+ ! La dame noire est déviée vers d8, et ta tour mate derrière elle.',
          },
          {
            fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1',
            arrows: [['h2', 'h3', 'best']],
            say: 'Pour ne pas subir ce mat : dès que tu as un moment de calme, donne de l’air à ton roi avec h3 (ou g3).',
          },
        ],
      },
      {
        id: 'att-cavalier',
        title: 'Les mats du cavalier',
        summary: 'Legs de Philidor, étouffée, Anastasia, mat arabe.',
        practice: 'smotheredMate',
        steps: [
          {
            fen: '5r1k/pp4pp/4Q3/q5N1/8/8/5PPP/6K1 w - - 0 1',
            say: '**Le legs de Philidor** : un mat en 4 coups à connaître par cœur. Commence par un échec de cavalier.',
            line: ['Nf7+', 'Kg8', 'Nh6+', 'Kh8', 'Qg8+', 'Rxg8', 'Nf7#'],
            mate: true,
            hint: 'Le cavalier va en f7, puis en h6 (échec double), puis la dame se sacrifie en g8.',
            win: 'Mat à l’étouffée ! Le sacrifice Dg8+ oblige la tour à boucher la dernière case du roi.',
          },
          {
            fen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1',
            say: '**Le mat à l’étouffée** en version courte : le roi est entouré de ses propres pièces.',
            line: ['Nf7#'],
            mate: true,
            hint: 'Le cavalier peut sauter en f7.',
            win: 'Le roi est prisonnier de sa tour et de ses pions.',
          },
          {
            fen: '8/4Nppk/8/8/8/3R4/6PP/6K1 w - - 0 1',
            say: '**Le mat d’Anastasia** : le cavalier e7 prend les cases de fuite, la tour mate sur la colonne h.',
            line: ['Rh3#'],
            mate: true,
            hint: 'Amène ta tour sur la colonne h.',
            win: 'Le cavalier contrôle g6 et g8 : le roi n’a plus d’air.',
          },
          {
            fen: '7k/pR6/5N2/8/8/8/5PPP/6K1 w - - 0 1',
            say: '**Le mat arabe** : la tour et le cavalier travaillent ensemble dans le coin.',
            line: ['Rh7#'],
            mate: true,
            hint: 'La tour peut venir en h7, protégée par le cavalier.',
            win: 'La tour h7 est protégée par le cavalier f6, qui tient aussi g8.',
          },
        ],
      },
      {
        id: 'att-diagonales',
        title: 'Les mats en diagonale',
        summary: 'Boden, Damiano et le trou en g7.',
        practice: 'mateIn2',
        steps: [
          {
            fen: '2kr3r/pp1n1ppp/2p5/8/2Q2B2/3B4/PP3PPP/6K1 w - - 0 1',
            say: '**Le mat de Boden** : deux fous qui se croisent devant le roi roqué côté dame. Ouvre la diagonale par un sacrifice.',
            line: ['Qxc6+', 'bxc6', 'Ba6#'],
            mate: true,
            hint: 'Ta dame peut se sacrifier en c6 pour ouvrir la case b7.',
            win: 'Fa6 mat : le fou f4 tient b8 et c7, le fou a6 donne échec.',
          },
          {
            fen: '5rk1/5pp1/6P1/7Q/8/8/5PPP/6K1 w - - 0 1',
            say: '**Le mat de Damiano** : un pion en g6 soutient la dame en h7.',
            line: ['Qh7#'],
            mate: true,
            win: 'La dame en h7, protégée par le pion g6 : le roi est coincé par sa propre tour.',
          },
          {
            fen: '5rk1/5p1p/5Pp1/8/8/8/3Q1PPP/6K1 w - - 0 1',
            say: '**Le pion f6 et la dame** : avec un pion blanc en f6, la case g7 devient un trou mortel. Amène ta dame, puis mate.',
            line: ['Qh6', 'Re8', 'Qg7#'],
            mate: true,
            hint: 'La dame vise h6, juste à côté de g7.',
            win: 'La dame en g7, protégée par le pion f6 : un motif qui revient très souvent.',
          },
        ],
      },
      {
        id: 'att-grec',
        title: 'Le sacrifice grec',
        summary: 'Fxh7+, Cg5+ et Dh5.',
        practice: 'kingsideAttack',
        steps: [
          {
            fen: 'r4rk1/pbqnbppp/1p2p3/2ppP3/3P3P/2PB1N2/PP3PP1/R1BQK2R w KQ - 0 1',
            arrows: [
              ['d3', 'h7', 'threat'],
              ['f3', 'g5', 'line'],
              ['d1', 'h5', 'line'],
            ],
            say: 'Le **sacrifice grec** : Fxh7+, puis Cg5+ et Dh5. Il marche quand le roi est roqué sans cavalier en f6, avec un pion blanc en e5 qui tient f6, et des pièces prêtes à arriver vite (ici le pion h4 soutient g5).',
          },
          {
            say: 'Toutes les conditions sont réunies. Lance l’attaque.',
            line: ['Bxh7+', 'Kxh7', 'Ng5+', 'Bxg5', 'hxg5+', 'Kg8', 'Qh5'],
            hint: 'Le fou d3 se sacrifie en h7.',
            win: 'Après Dh5, la colonne h est ouverte et la menace Dh7 mat est terrible. Si le roi refuse le fou (…Rh8), tu as gagné un pion avec une attaque énorme.',
          },
          {
            say: 'Avant de sacrifier, vérifie trois choses : le cavalier noir ne peut pas revenir en f6, ton cavalier peut aller en g5, et ta dame arrive en h5 ou en g4.',
          },
        ],
      },
    ],
  },
  {
    id: 'pieges',
    title: "Les pièges d'ouverture",
    level: 'Intermédiaire',
    tone: 'orange',
    blurb: 'Les pièges qu’on croise sans arrêt entre 800 et 1500 : savoir les tendre, et surtout ne pas y tomber.',
    lessons: [
      {
        id: 'pie-classiques',
        title: 'Blackburne et Légal',
        summary: 'Deux pièges qui gagnent tout de suite.',
        practice: 'opening',
        steps: [
          {
            fen: 'r1bqkbnr/pppp1ppp/8/4N3/2BnP3/8/PPPP1PPP/RNBQK2R b KQkq - 0 4',
            say: '**Le piège de Blackburne** : 1.e4 e5 2.Cf3 Cc6 3.Fc4 Cd4!? 4.Cxe5?. Les Blancs croient gagner un pion. Avec les Noirs, trouve le coup qui attaque deux choses à la fois.',
            line: ['Qg5'],
            hint: 'Ta dame peut attaquer le cavalier e5 et le pion g2.',
            win: 'Dg5 attaque le cavalier e5 et le pion g2. Et si 5.Cxf7?, la suite est terrible…',
          },
          {
            fen: 'r1b1kbnr/pppp1Npp/8/8/3nq3/8/PPPPBP1P/RNBQKR2 b Qkq - 1 7',
            say: '…5.Cxf7? Dxg2 6.Tf1 Dxe4+ 7.Fe2. Donne le mat !',
            line: ['Nf3#'],
            mate: true,
            hint: 'Le cavalier d4 a une case magique près du roi blanc.',
            win: "Cf3 mat ! Le fou e2 est cloué par ta dame et le roi n'a aucune case.",
          },
          {
            fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
            say: '**Le mat de Légal** : 1.e4 e5 2.Cf3 d6 3.Fc4 Fg4 4.Cc3 g6?. Le fou g4 cloue ton cavalier f3… en apparence. Avec les Blancs, ose le sacrifice de dame !',
            line: ['Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'],
            hint: 'Ton cavalier f3 peut prendre e5, même si ta dame tombe.',
            win: "Mat de Légal : trois pièces mineures contre une dame, et c'est mat.",
          },
        ],
      },
      {
        id: 'pie-foie',
        title: 'Le foie frit',
        summary: 'Défense des deux cavaliers : le piège de 5...Cxd5.',
        side: 'b',
        practice: 'opening',
        steps: [
          {
            fen: 'r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5',
            say: 'Défense des deux cavaliers : 1.e4 e5 2.Cf3 Cc6 3.Fc4 Cf6 4.Cg5 d5 5.exd5. Le coup naturel 5...Cxd5? tombe dans un piège célèbre.',
          },
          {
            say: 'Avec les Noirs, joue le bon coup : chasse le fou au lieu de reprendre le pion.',
            line: ['Na5'],
            alt: ['Nd4', 'b5'],
            hint: 'Ton cavalier c6 peut attaquer le fou c4.',
            win: '5...Ca5 ! Le fou doit partir, et les Noirs ont du jeu pour le pion. 5...Cd4 et 5...b5 se jouent aussi.',
          },
          {
            fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6',
            side: 'w',
            say: 'Et si les Noirs reprennent 5...Cxd5? Avec les Blancs, lance l’attaque du foie frit.',
            line: ['Nxf7', 'Kxf7', 'Qf3+', 'Ke6', 'Nc3'],
            alt: ['d4'],
            hint: 'Le cavalier se sacrifie en f7.',
            win: 'Cxf7 ! Rxf7 Df3+ : le roi noir doit aller au centre, sous le feu de toutes tes pièces. (6.d4 est aussi très fort.)',
          },
        ],
      },
      {
        id: 'pie-petrov',
        title: 'Le piège de la Petrov',
        summary: 'Ne jamais copier les coups de l’adversaire.',
        side: 'b',
        practice: 'opening',
        steps: [
          {
            fen: 'rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3',
            say: 'Défense Petrov : 1.e4 e5 2.Cf3 Cf6 3.Cxe5. Le réflexe de copier avec 3...Cxe4 est risqué : il mène tout droit au piège qui suit. Avec les Noirs, joue d’abord le bon coup.',
            line: ['d6'],
            alt: ['Qe7'],
            hint: 'Chasse d’abord le cavalier e5.',
            win: '3...d6 ! Le cavalier doit reculer, et ensuite seulement …Cxe4.',
          },
          {
            fen: 'rnbqkb1r/pppp1ppp/5n2/4N3/8/8/PPPPQPPP/RNB1KB1R w KQkq - 2 5',
            side: 'w',
            say: 'Si les Noirs jouent quand même 3...Cxe4? 4.De2 Cf6??, la dame blanche et le roi noir sont sur la colonne e. Avec les Blancs, gagne la dame.',
            line: ['Nc6+'],
            hint: 'Le cavalier découvre un échec de ta dame et attaque la dame d8.',
            win: 'Cc6+ ! Échec à la découverte, et la dame d8 tombe.',
          },
        ],
      },
      {
        id: 'pie-elephant',
        title: "Le piège de l'éléphant",
        summary: 'Quand le clouage n’en est pas un.',
        side: 'b',
        practice: 'opening',
        steps: [
          {
            fen: 'r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6',
            say: 'Gambit Dame refusé : 1.d4 d5 2.c4 e6 3.Cc3 Cf6 4.Fg5 Cbd7 5.cxd5 exd5 6.Cxd5??. Les Blancs croient gagner un pion grâce au clouage du cavalier f6. Avec les Noirs, prouve le contraire.',
            line: ['Nxd5', 'Bxd8', 'Bb4+', 'Qd2', 'Bxd2+', 'Kxd2', 'Kxd8'],
            hint: 'Prends le cavalier même si ta dame est attaquée : tu as un échec en réserve.',
            win: '…Fb4+ ! Les Blancs doivent rendre la dame, et tu finis avec une pièce de plus.',
          },
        ],
      },
      {
        id: 'pie-arche',
        title: "L'arche de Noé",
        summary: 'Enfermer le fou espagnol.',
        side: 'b',
        practice: 'opening',
        steps: [
          {
            fen: 'r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8',
            say: 'Partie espagnole : 1.e4 e5 2.Cf3 Cc6 3.Fb5 a6 4.Fa4 d6 5.d4 b5 6.Fb3 Cxd4 7.Cxd4 exd4 8.Dxd4??. Le fou b3 va se retrouver enfermé. Avec les Noirs, referme le piège.',
            line: ['c5', 'Qd5', 'Be6', 'Qc6+', 'Bd7', 'Qd5', 'c4'],
            hint: 'Un pion chasse la dame, puis il ira en c4.',
            win: '…c4 ! Le fou b3 n’a plus aucune case : l’arche de Noé est refermée.',
          },
        ],
      },
    ],
  },
  {
    id: 'pions',
    title: 'Les finales de pions',
    level: 'Intermédiaire',
    tone: 'purple',
    blurb: 'Le carré, l’opposition, la percée et le pion de la tour : les finales où chaque tempo compte.',
    lessons: [
      {
        id: 'fin-carre',
        title: 'La règle du carré',
        summary: 'Le roi rattrape-t-il le pion ?',
        practice: 'pawnEndgame',
        steps: [
          {
            fen: '8/8/8/6k1/1P6/8/8/7K b - - 0 1',
            side: 'w',
            squares: ['b4', 'c4', 'd4', 'e4', 'f4', 'b5', 'f5', 'b6', 'f6', 'b7', 'f7', 'b8', 'c8', 'd8', 'e8', 'f8'],
            say: 'Pion passé contre roi seul : imagine un **carré** entre le pion et sa case de promotion. Si le roi adverse peut entrer dans ce carré, il rattrape le pion.',
          },
          {
            say: "Ici c'est aux Noirs de jouer. Entre dans le carré pour rattraper le pion.",
            line: ['Kf5'],
            alt: ['Kf4', 'Kf6'],
            hint: 'Va vers la colonne f.',
            win: 'Ton roi est dans le carré : le pion ne passera pas.',
          },
          {
            fen: '8/8/8/6k1/1P6/8/8/7K w - - 0 1',
            say: "Même position, mais c'est **aux Blancs** de jouer. Le carré rétrécit quand le pion avance : pousse-le !",
            line: ['b5'],
            hint: 'Le pion avance, le carré rapetisse.',
            win: 'Le roi noir ne peut plus entrer dans le nouveau carré : le pion ira à dame.',
          },
        ],
      },
      {
        id: 'fin-opposition',
        title: "L'opposition",
        summary: 'Le duel des rois.',
        practice: 'pawnEndgame',
        steps: [
          {
            fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',
            say: "Quand les deux rois se font face avec **une case entre eux**, on parle d'**opposition**. Celui qui doit jouer est obligé de céder le passage. En finale de pions, c'est souvent ce qui décide du résultat.",
          },
          {
            say: "Les rois se font face et c'est à toi de jouer. Utilise ton **coup de réserve** pour donner le trait aux Noirs.",
            line: ['e3'],
            hint: "Ton pion peut avancer d'une seule case.",
            win: "Avec e3, c'est aux Noirs de jouer : leur roi doit s'écarter.",
          },
          {
            fen: '8/8/3k4/8/4K3/4P3/8/8 w - - 0 2',
            say: "Les Noirs ont dû s'écarter (1...Rd6). Avance ton roi du côté opposé pour gagner du terrain.",
            line: ['Kf5'],
            alt: ['Kd4', 'Kf4'],
            hint: 'Va sur la case que le roi noir ne surveille plus.',
            win: "Ton roi gagne du terrain : il va escorter le pion jusqu'à la promotion.",
          },
        ],
      },
      {
        id: 'pf-percee',
        title: 'La percée',
        summary: 'Sacrifier un pion pour en faire passer un autre.',
        practice: 'pawnEndgame',
        steps: [
          {
            fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1',
            say: 'Trois pions contre trois, et pourtant les Blancs gagnent : il existe une **percée**. Le principe : sacrifier un pion pour en libérer un autre, plus vite que le roi adverse ne peut revenir.',
          },
          {
            say: 'Trouve la percée.',
            line: ['b6', 'axb6', 'c6', 'bxc6', 'a6'],
            hint: 'Pousse le pion du milieu.',
            win: 'b6 ! Après …axb6 c6 ou …cxb6 a6, un de tes pions passe et ira à dame : le roi noir est trop loin.',
          },
        ],
      },
      {
        id: 'pf-tour',
        title: 'Le pion de la tour',
        summary: 'La nulle qu’il faut connaître.',
        side: 'b',
        practice: 'pawnEndgame',
        steps: [
          {
            fen: '8/3k4/8/1K6/P7/8/8/8 b - - 0 1',
            say: 'Avec un pion de la tour (colonne a ou h), le camp qui défend fait nulle s’il amène son roi dans le coin, devant le pion : le roi adverse ne pourra jamais l’en déloger.',
          },
          {
            say: 'Avec les Noirs, cours vers le coin a8.',
            line: ['Kc7'],
            alt: ['Kc8', 'Kd8'],
            hint: 'Ton roi doit atteindre b8 ou a8.',
            win: 'Ton roi arrive à temps dans le coin : c’est nulle, même avec un pion de moins.',
          },
        ],
      },
    ],
  },
  {
    id: 'tours',
    title: 'Les finales de tours',
    level: 'Avancé',
    tone: 'pink',
    blurb: 'Les finales les plus fréquentes : couper le roi, Philidor, Lucena et la tour derrière le pion passé.',
    lessons: [
      {
        id: 'ft-couper',
        title: 'Couper le roi',
        summary: 'Ta tour fait barrage.',
        practice: 'rookEndgame',
        steps: [
          {
            fen: '8/8/5k2/3P4/3K4/8/7R/r7 w - - 0 1',
            say: 'Tour et pion contre tour : ta tour sert d’abord à **couper** le roi adverse, c’est-à-dire à l’empêcher de traverser une colonne. Un roi coupé ne peut plus défendre la case de promotion.',
          },
          {
            say: 'Coupe le roi noir de ton pion d.',
            line: ['Re2'],
            hint: 'Ta tour se place sur la colonne qui sépare le roi noir de ton pion.',
            win: 'Te2 ! Le roi noir ne peut plus franchir la colonne e : ton roi et ton pion avanceront tranquillement.',
          },
        ],
      },
      {
        id: 'ft-philidor',
        title: 'La défense Philidor',
        summary: 'La tour sur ta 3e rangée.',
        side: 'b',
        practice: 'rookEndgame',
        steps: [
          {
            fen: '4k3/R7/8/3KP3/8/8/8/1r6 b - - 0 1',
            say: 'La défense la plus utile en finale de tours : le roi devant le pion, la tour sur ta **3e rangée** (ici la 6e) pour empêcher le roi blanc d’avancer. Quand le pion avance, la tour descend et donne des échecs par derrière.',
          },
          {
            say: 'Avec les Noirs, place ta tour sur la 6e rangée, comme Philidor.',
            line: ['Rb6'],
            free: true,
            hint: 'Ta tour b1 monte en b6.',
            win: '…Tb6 ! Si le roi blanc veut avancer, il doit pousser e6 : ta tour descend alors en b1 et donne échec par derrière. Nulle.',
          },
        ],
      },
      {
        id: 'ft-lucena',
        title: 'Le pont de Lucena',
        summary: 'La position gagnante à connaître.',
        practice: 'rookEndgame',
        steps: [
          {
            fen: '1K6/1P2k3/8/8/8/8/2r5/3R4 w - - 0 1',
            say: 'La position gagnante à connaître : ton roi devant ton pion sur la 7e rangée, le roi adverse coupé. Pour sortir ton roi sans subir d’échecs sans fin, tu construis un **pont** avec ta tour sur la 4e rangée.',
          },
          {
            say: 'Construis le pont : amène ta tour sur la 4e rangée.',
            line: ['Rd4'],
            alt: ['Rd5'],
            hint: 'Ta tour d1 monte en d4.',
            win: 'Td4 ! Ensuite ton roi sort (Rc7, Rb6…) et quand la tour noire donne échec, ta tour s’interpose sur la 4e rangée : le pion fera dame.',
          },
        ],
      },
      {
        id: 'ft-derriere',
        title: 'Derrière le pion passé',
        summary: 'La règle de Tarrasch.',
        practice: 'rookEndgame',
        steps: [
          {
            fen: 'r7/6kp/6p1/P7/8/6P1/7P/3R2K1 w - - 0 1',
            say: 'La règle de Tarrasch : les tours vont **derrière les pions passés**, les tiens comme ceux de l’adversaire. Derrière son pion, la tour le pousse ; devant, elle le gêne.',
          },
          {
            say: 'Place ta tour derrière ton pion passé a5.',
            line: ['Ra1'],
            hint: 'Ta tour va sur la colonne a, derrière le pion.',
            win: 'Ta1 ! Plus le pion avance, plus ta tour devient active, et la tour noire reste collée devant lui.',
          },
        ],
      },
    ],
  },
  {
    id: 'strategie',
    title: 'Penser stratégie',
    level: 'Intermédiaire',
    tone: 'green',
    blurb: 'Quand il n’y a pas de tactique : colonnes ouvertes, avant-postes, bons et mauvais fous, pions passés.',
    lessons: [
      {
        id: 'st-colonne',
        title: 'Les colonnes ouvertes',
        summary: 'Une autoroute pour les tours.',
        steps: [
          {
            fen: 'r4rk1/pbqn1ppp/1pp5/4p3/4P3/2P1BN2/PP2QPPP/R4RK1 w - - 0 1',
            squares: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'],
            say: 'Une **colonne ouverte** (sans pion) est une autoroute pour les tours. Celui qui la contrôle peut ensuite pénétrer sur la 7e rangée adverse.',
          },
          {
            say: 'La colonne d est ouverte. Prends-la avec une tour.',
            line: ['Rfd1'],
            alt: ['Rad1'],
            free: true,
            hint: 'Une de tes tours va en d1.',
            win: 'Td1 ! Ta tour contrôle la colonne, et l’autre pourra venir la doubler.',
          },
        ],
      },
      {
        id: 'st-avant-poste',
        title: "L'avant-poste",
        summary: 'La case que les pions adverses ne peuvent plus attaquer.',
        steps: [
          {
            fen: 'r4rk1/ppq1bppp/3p4/4p3/2P1P3/2N5/PP2QPPP/R4RK1 w - - 0 1',
            squares: ['d5'],
            say: 'Un **avant-poste** est une case protégée par tes pions qu’aucun pion adverse ne peut attaquer. Un cavalier installé là vaut souvent une tour. Ici, d5 est parfait : protégé par c4 et e4, et les Noirs n’ont plus de pion c ni e pour le chasser.',
          },
          {
            say: 'Installe ton cavalier sur l’avant-poste.',
            line: ['Nd5'],
            free: true,
            hint: 'Le cavalier c3 saute en d5, en attaquant la dame au passage.',
            win: 'Cd5 ! Il attaque la dame et le fou, et aucun pion ne pourra jamais le chasser.',
          },
        ],
      },
      {
        id: 'st-fous',
        title: 'Bon fou, mauvais fou',
        summary: 'Échanger sa pièce la plus faible.',
        side: 'b',
        steps: [
          {
            fen: 'rnb1kbnr/p1pq1ppp/1p2p3/3pP3/3P4/3B1N2/PPP2PPP/RNBQK2R b KQkq - 3 5',
            say: 'Un fou est **mauvais** quand tes pions sont sur des cases de sa couleur : il bute contre eux. Ici, le fou c8 noir est enfermé derrière d5 et e6, deux cases blanches. Le fou d3 blanc, lui, est excellent.',
          },
          {
            say: 'Avec les Noirs, propose l’échange de ton mauvais fou contre son bon fou.',
            line: ['Ba6'],
            free: true,
            hint: 'Ton fou c8 peut sortir par a6, grâce au pion b6.',
            win: '…Fa6 ! Si les Blancs échangent, ton plus mauvais fou disparaît contre leur meilleure pièce.',
          },
        ],
      },
      {
        id: 'st-passe',
        title: 'Le pion passé',
        summary: 'Il doit avancer.',
        steps: [
          {
            fen: '2r3k1/5ppp/8/3P4/8/8/5PPP/3R2K1 w - - 0 1',
            say: 'Un **pion passé** n’a plus aucun pion adverse devant lui ni sur les colonnes voisines. C’est la meilleure arme en finale : il faut le pousser, avec une tour derrière lui.',
          },
          {
            say: 'Pousse ton pion passé.',
            line: ['d6'],
            free: true,
            hint: 'Le pion d5 avance, soutenu par ta tour d1.',
            win: 'd6 ! Le pion avance, ta tour le pousse par derrière, et la tour noire doit s’en occuper au lieu d’attaquer.',
          },
        ],
      },
    ],
  },
]

export const ALL_LESSONS: { course: Course; lesson: Lesson }[] = COURSES.flatMap((course) => course.lessons.map((lesson) => ({ course, lesson })))

export function findLesson(id: string) {
  const i = ALL_LESSONS.findIndex((x) => x.lesson.id === id)
  if (i < 0) return null
  return { ...ALL_LESSONS[i], index: i, next: ALL_LESSONS[i + 1] }
}

/** Position each step of a lesson starts from (a step without fen continues the previous one). */
export function stepStarts(lesson: Lesson): string[] {
  const out: string[] = []
  let fen = START
  for (const step of lesson.steps) {
    if (step.fen) fen = step.fen
    out.push(fen)
    if (step.line) {
      const c = new Chess(fen)
      for (const san of step.line) c.move(san)
      fen = c.fen()
    }
  }
  return out
}
