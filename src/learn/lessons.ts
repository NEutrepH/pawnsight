import { Chess } from 'chess.js'
import type { Course, Lesson } from './types'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/**
 * The lessons. Every challenge is checked by src/learn/content.test.ts
 * (legal moves, and with ENGINE=1, that Stockfish agrees with the answer).
 */
export const COURSES: Course[] = [
  {
    id: 'bases',
    title: 'Les bases solides',
    level: 'Débutant',
    tone: 'green',
    blurb: 'Valeur des pièces, règles spéciales, mat ou pat, pièces en prise : ce qui fait gagner ou perdre la plupart des parties.',
    lessons: [
      {
        id: 'bases-valeur',
        title: 'La valeur des pièces',
        summary: 'Compter avant de prendre.',
        steps: [
          {
            fen: START,
            say: "Chaque pièce a une valeur, à retenir par cœur : **pion 1**, **cavalier 3**, **fou 3**, **tour 5**, **dame 9**. Le roi n'a pas de prix : s'il est maté, la partie est finie. Avant d'échanger ou de prendre, fais toujours le compte.",
          },
          {
            fen: '6k1/5ppp/1q6/3N4/5r2/8/5PPP/6K1 w - - 0 1',
            say: 'Ton cavalier attaque deux pièces noires. Laquelle rapporte le plus ? Prends-la.',
            line: ['Nxb6'],
            hint: 'Une dame vaut presque deux tours.',
            win: 'Bien vu : la dame vaut 9 points, la tour seulement 5.',
          },
          {
            fen: '6k1/5ppp/b3p3/3n4/8/3Q4/5PPP/6K1 w - - 0 1',
            say: 'Ta dame est attaquée par le fou a6. Le cavalier d5 est tentant, mais il est défendu par le pion e6. Que fais-tu ?',
            line: ['Qxa6'],
            hint: "Prends la pièce qui t'attaque : elle n'est pas défendue.",
            win: 'Parfait : tu gagnes un fou et ta dame est sauvée. Dxd5 aurait perdu la dame contre un cavalier.',
          },
          {
            say: "Le réflexe à prendre : avant chaque prise, demande-toi « cette pièce est-elle défendue ? ». Prendre une pièce défendue avec une pièce plus chère, c'est perdre des points.",
          },
        ],
      },
      {
        id: 'bases-regles',
        title: 'Roque, prise en passant, promotion',
        summary: 'Les trois règles spéciales.',
        steps: [
          {
            fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
            say: "Le **petit roque** met ton roi à l'abri et active ta tour. Fais glisser ton roi de deux cases vers la droite, de e1 à g1 : la tour saute de l'autre côté.",
            line: ['O-O'],
            free: true,
            hint: 'Déplace le roi de e1 vers g1.',
            win: 'Roi en sécurité, tour prête à venir au centre.',
          },
          {
            say: "On ne peut pas roquer si le roi est en échec, s'il doit traverser une case attaquée, ou si le roi ou cette tour ont déjà bougé. Le **grand roque**, côté dame, fonctionne pareil : le roi va en c1 et la tour en d1.",
          },
          {
            fen: 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
            say: "Le pion noir vient d'avancer de **deux cases**, de d7 à d5, et il est passé juste à côté de ton pion e5. Tu peux le prendre **en passant**, comme s'il n'avait avancé que d'une case : joue exd6.",
            line: ['exd6'],
            free: true,
            hint: 'Ton pion e5 va en d6 et le pion d5 disparaît.',
            win: "C'est la prise en passant. Elle n'est possible qu'au coup qui suit immédiatement l'avance de deux cases.",
          },
          {
            fen: '8/4P1k1/8/8/8/8/6K1/8 w - - 0 1',
            say: 'Un pion qui atteint la dernière rangée se transforme : c\'est la **promotion**. Pousse ton pion en e8, il deviendra une dame.',
            line: ['e8=Q'],
            free: true,
            win: 'Une nouvelle dame ! On peut aussi choisir une tour, un fou ou un cavalier, mais la dame est presque toujours le meilleur choix.',
          },
        ],
      },
      {
        id: 'bases-mat-pat',
        title: 'Échec et mat, ou pat ?',
        summary: 'Gagner au lieu de faire nulle.',
        steps: [
          {
            fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
            side: 'w',
            squares: ['g8', 'g7', 'h7'],
            say: "**Mat** : le roi est attaqué et n'a aucune parade. **Pat** : le roi n'est pas attaqué, mais son camp n'a plus aucun coup légal, et la partie est **nulle**. Ici les Noirs doivent jouer : leur roi n'est pas en échec et ne peut aller nulle part. C'est pat !",
          },
          {
            fen: '7k/1Q6/6K1/8/8/8/8/8 w - - 0 1',
            say: 'À toi : donne **échec et mat** en un coup.',
            line: ['Qg7#'],
            mate: true,
            hint: 'Ta dame peut venir juste à côté du roi noir, protégée par ton roi.',
            win: "Mat ! Le roi noir est attaqué et n'a plus aucune case.",
          },
          {
            fen: '7k/5K2/8/6Q1/8/8/8/8 w - - 0 1',
            say: "Attention au piège : ici, **Dg6 serait pat** et tu ne gagnerais pas ! Trouve un coup qui mate.",
            line: ['Qg7#'],
            mate: true,
            hint: 'Mets la dame sur une case voisine du roi noir, protégée par ton roi.',
            win: "Mat. Quand tu as une grosse avance, vérifie toujours que l'adversaire a encore un coup à jouer.",
          },
          {
            fen: '7k/5K2/6Q1/8/8/8/8/8 b - - 0 1',
            side: 'w',
            squares: ['g8', 'g7', 'h7'],
            say: "Voilà ce qu'il ne fallait pas faire : après Dg6, le roi noir n'est pas en échec mais ne peut plus bouger. Pat, partie nulle.",
          },
        ],
      },
      {
        id: 'bases-en-prise',
        title: 'Les pièces en prise',
        summary: 'Ne rien donner, tout prendre.',
        steps: [
          {
            fen: 'r2q1rk1/ppp2ppp/2n5/8/4n3/5N2/PPPN1PPP/R2Q1RK1 w - - 0 1',
            say: "Une pièce **en prise** est attaquée et pas assez défendue. À notre niveau, c'est la première source de points perdus… et gagnés !",
          },
          {
            say: 'Une pièce noire est en prise. Trouve-la et prends-la.',
            line: ['Nxe4'],
            hint: 'Regarde ce que ton cavalier d2 attaque.',
            win: 'Le cavalier e4 n\'était défendu par personne : trois points de plus.',
          },
          {
            fen: '7r/pppk4/8/8/8/8/PB3PPP/6K1 w - - 0 1',
            say: "Les pièces à longue portée se font souvent oublier. Une tour noire est en prise : trouve-la.",
            line: ['Bxh8'],
            hint: 'Suis la grande diagonale de ton fou.',
            win: 'La tour h8 était seule au bout de la diagonale.',
          },
          {
            say: "À chaque coup, deux questions : « Qu'est-ce que mon adversaire attaque ? » et « Qu'est-ce que je peux prendre gratuitement ? ». Cette habitude vaut des centaines de points.",
          },
        ],
      },
    ],
  },
  {
    id: 'mats',
    title: 'Les mats essentiels',
    level: 'Débutant',
    tone: 'red',
    blurb: "Les motifs de mat qu'on retrouve sans cesse, pour finir les parties gagnées et ne pas tomber dans les pièges.",
    lessons: [
      {
        id: 'mats-couloir',
        title: 'Le mat du couloir',
        summary: 'Le roi enfermé derrière ses pions.',
        steps: [
          {
            fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
            arrows: [['d1', 'd8', 'threat']],
            say: 'Le roi noir est enfermé derrière ses propres pions. Une tour qui arrive sur la dernière rangée le mate : c\'est le **mat du couloir**.',
          },
          {
            say: 'Donne le mat !',
            line: ['Rd8#'],
            mate: true,
            win: 'Mat du couloir ! Les pions f7, g7 et h7 empêchent le roi de fuir.',
          },
          {
            fen: '3r2k1/2q2ppp/8/8/8/8/3R1PPP/3Q2K1 w - - 0 1',
            say: 'Ici la tour d8 garde la dernière rangée. Élimine-la, et le mat suivra.',
            line: ['Rxd8+', 'Qxd8', 'Qxd8#'],
            hint: 'Commence par prendre en d8, avec échec.',
            win: 'La dame noire a dû reprendre, et ta dame a fini le travail sur la même case.',
          },
          {
            fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1',
            arrows: [['h2', 'h3', 'best']],
            say: "Pour ne pas subir ce mat : dès que tu as un moment de calme, donne de l'air à ton roi avec h3 (ou g3).",
          },
        ],
      },
      {
        id: 'mats-dame',
        title: 'Mater avec la dame',
        summary: 'Dame et roi contre roi seul.',
        steps: [
          {
            fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1',
            say: "Avec dame et roi contre roi seul, la recette : la dame repousse le roi adverse vers un bord, puis ton roi vient l'aider. Le mat se donne toujours au bord de l'échiquier.",
          },
          {
            say: 'Le roi noir est dans le coin. Mate-le en un coup.',
            line: ['Qh8#'],
            mate: true,
            hint: 'La dernière rangée est libre.',
            win: 'Mat ! Ton roi contrôle a7 et b7, la dame toute la rangée.',
          },
          {
            fen: '7k/8/6K1/5Q2/8/8/8/8 w - - 0 1',
            say: 'Encore un, mais attention : **Df7 serait pat**. Trouve le mat.',
            line: ['Qf8#'],
            mate: true,
            hint: 'Va sur la dernière rangée.',
            win: 'Mat, en restant loin du roi noir : aucun risque de pat.',
          },
        ],
      },
      {
        id: 'mats-escalier',
        title: "Le mat de l'escalier",
        summary: 'Deux tours qui se relaient.',
        steps: [
          {
            fen: '8/4k3/R7/8/8/8/8/1R4K1 w - - 0 1',
            arrows: [['a6', 'h6', 'line']],
            say: "Avec deux tours, on pousse le roi rangée par rangée, comme on descend un escalier : une tour coupe une rangée, l'autre donne échec sur la suivante.",
          },
          {
            say: "La tour a6 coupe la 6e rangée. Donne échec sur la 7e avec l'autre tour, puis mate sur la 8e.",
            line: ['Rb7+', 'Kf8', 'Ra8#'],
            mate: true,
            hint: 'La tour b1 peut monter en b7.',
            win: "Mat de l'escalier : deux tours, deux marches.",
          },
        ],
      },
      {
        id: 'mats-berger',
        title: 'Le coup du berger',
        summary: 'Le mat en 4 coups, et comment le parer.',
        steps: [
          {
            fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
            side: 'b',
            arrows: [
              ['h5', 'f7', 'threat'],
              ['c4', 'f7', 'threat'],
            ],
            say: 'Après 1.e4 e5 2.Fc4 Cc6 3.Dh5, la dame et le fou visent ensemble le pion f7, protégé seulement par le roi. Les Blancs menacent **Dxf7 mat**.',
          },
          {
            say: "Tu as les Noirs. Défends f7, de préférence **en attaquant la dame**.",
            line: ['g6'],
            alt: ['Qe7', 'Qf6'],
            hint: 'Un pion peut à la fois couper la diagonale h5-f7 et chasser la dame.',
            win: 'g6 bloque la diagonale et chasse la dame. Après 4.Df3, joue Cf6 et tout est défendu.',
          },
          {
            fen: 'rnbqk2r/pppp1ppp/5n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
            say: 'Et si les Noirs oublient la menace ? 1.e4 e5 2.Fc4 Fc5 3.Dh5 Cf6?? Punis-les avec les Blancs.',
            line: ['Qxf7#'],
            mate: true,
            win: 'Le coup du berger : mat en 4 coups. Maintenant tu sais le donner… et ne jamais le subir.',
          },
        ],
      },
      {
        id: 'mats-motifs',
        title: 'Trois motifs à connaître',
        summary: "Étouffée, Anastasia, le trou en g7.",
        steps: [
          {
            fen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1',
            say: '**Le mat à l\'étouffée** : le roi est entouré de ses propres pièces. Un cavalier suffit.',
            line: ['Nf7#'],
            mate: true,
            hint: 'Le cavalier peut sauter en f7.',
            win: 'Mat à l\'étouffée : le roi est prisonnier de sa tour et de ses pions.',
          },
          {
            fen: '8/4Nppk/8/8/8/3R4/6PP/6K1 w - - 0 1',
            say: '**Le mat d\'Anastasia** : le cavalier e7 prend les cases de fuite, la tour mate sur la colonne h.',
            line: ['Rh3#'],
            mate: true,
            hint: 'Amène ta tour sur la colonne h.',
            win: 'Le cavalier contrôle g6 et g8 : le roi n\'a plus d\'air.',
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
        steps: [
          {
            fen: 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
            arrows: [['b5', 'e8', 'line']],
            say: 'Le fou b5 **cloue** le cavalier c6 : s\'il bougeait, le roi e8 serait en échec, c\'est interdit. Une pièce clouée ne défend plus vraiment.',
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
        steps: [
          {
            fen: '8/8/8/8/2k3q1/8/6PP/R6K w - - 0 1',
            say: "L'**enfilade**, c'est le contraire du clouage : la pièce la plus précieuse est devant. Elle doit s'écarter, et on prend celle qui est derrière.",
          },
          {
            say: 'Donne l\'échec qui aligne le roi et la dame noirs.',
            line: ['Ra4+', 'Kc5', 'Rxg4'],
            hint: 'Le roi et la dame sont sur la 4e rangée.',
            win: 'Le roi a dû s\'écarter, et ta tour a pris la dame cachée derrière lui.',
          },
        ],
      },
      {
        id: 'tac-decouverte',
        title: "L'attaque à la découverte",
        summary: 'Une pièce bouge, une autre attaque.',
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
            win: 'Échec à la découverte : les Noirs parent l\'échec, tu prends la dame.',
          },
        ],
      },
      {
        id: 'tac-defenseur',
        title: 'Éliminer le défenseur',
        summary: 'Prendre la pièce qui protège tout.',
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
    id: 'debut',
    title: 'Bien débuter une partie',
    level: 'Débutant',
    tone: 'amber',
    blurb: "Les principes d'ouverture, les erreurs classiques et deux pièges célèbres. La suite se travaille dans l'onglet Ouvertures.",
    lessons: [
      {
        id: 'debut-principes',
        title: "Les trois règles d'or",
        summary: 'Centre, développement, roque.',
        steps: [
          {
            fen: START,
            arrows: [
              ['e2', 'e4', 'best'],
              ['d2', 'd4', 'best'],
            ],
            squares: ['d4', 'e4', 'd5', 'e5'],
            say: '**1. Occupe le centre** (les cases d4, e4, d5, e5). **2. Développe tes pièces** : cavaliers et fous d\'abord. **3. Mets ton roi à l\'abri** en roquant.',
          },
          {
            fen: START,
            say: 'Joue un premier coup qui prend le centre.',
            line: ['e4'],
            alt: ['d4', 'c4', 'Nf3'],
            free: true,
            win: 'Bon début : un pion au centre, et des diagonales ouvertes pour tes pièces.',
          },
          {
            fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
            say: 'Les Noirs ont répondu 1...e5. Développe un cavalier vers le centre.',
            line: ['Nf3'],
            alt: ['Nc3'],
            free: true,
            win: 'Le cavalier f3 attaque e5 et surveille le centre.',
          },
          {
            fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
            say: 'Sors maintenant un fou sur une bonne diagonale : il libère aussi la place pour roquer.',
            line: ['Bc4'],
            alt: ['Bb5'],
            free: true,
            win: 'Le fou vise f7, le point faible des Noirs, et la voie est libre pour le roque.',
          },
          {
            fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5',
            say: 'Tes pièces sont sorties. Mets ton roi à l\'abri.',
            line: ['O-O'],
            free: true,
            win: 'Roi à l\'abri, tour activée : tu es prêt pour le milieu de partie.',
          },
          {
            say: 'Centre, développement, roque : si tu fais ces trois choses dans les dix premiers coups, tu auras déjà une meilleure position que la plupart des joueurs de ton niveau.',
          },
        ],
      },
      {
        id: 'debut-erreurs',
        title: 'Punir une sortie de dame',
        summary: 'Développer en gagnant du temps.',
        side: 'b',
        steps: [
          {
            fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2',
            arrows: [
              ['h5', 'e5', 'threat'],
              ['h5', 'f7', 'threat'],
            ],
            say: 'Les erreurs classiques : sortir la dame trop tôt, jouer deux fois la même pièce, pousser les pions du bord. Ici les Blancs ont joué 2.Dh5 : la dame attaque e5 et vise f7.',
          },
          {
            say: 'Tu as les Noirs. Défends e5 en développant une pièce.',
            line: ['Nc6'],
            hint: 'Un cavalier peut protéger e5.',
            win: 'Cc6 défend e5 et développe. La dame blanche va devoir bouger encore.',
          },
          {
            fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4',
            say: 'Après 3.Fc4 g6 4.Df3, les Blancs menacent encore Dxf7 mat. Pare la menace en développant.',
            line: ['Nf6'],
            hint: 'Un cavalier en f6 bouche la colonne f.',
            win: 'Cf6 bloque la dame et développe : les Noirs ont déjà deux pièces sorties, la dame blanche a perdu son temps.',
          },
          {
            say: "Retiens : si l'adversaire sort sa dame trop tôt, développe tes pièces **en l'attaquant**. Chaque coup qu'elle passe à fuir est un coup gagné pour toi.",
          },
        ],
      },
      {
        id: 'debut-pieges',
        title: 'Deux pièges célèbres',
        summary: 'Blackburne et Légal.',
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
            win: 'Cf3 mat ! Le fou e2 est cloué par ta dame et le roi n\'a aucune case.',
          },
          {
            fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
            say: '**Le mat de Légal** : 1.e4 e5 2.Cf3 d6 3.Fc4 Fg4 4.Cc3 g6?. Le fou g4 cloue ton cavalier f3… en apparence. Avec les Blancs, ose le sacrifice de dame !',
            line: ['Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'],
            hint: 'Ton cavalier f3 peut prendre e5, même si ta dame tombe.',
            win: 'Mat de Légal : trois pièces mineures contre une dame, et c\'est mat.',
          },
        ],
      },
    ],
  },
  {
    id: 'finales',
    title: 'Les finales essentielles',
    level: 'Intermédiaire',
    tone: 'purple',
    blurb: 'La règle du carré, l’opposition et le mat avec une tour : pour transformer un avantage en victoire.',
    lessons: [
      {
        id: 'fin-carre',
        title: 'La règle du carré',
        summary: 'Le roi rattrape-t-il le pion ?',
        steps: [
          {
            fen: '8/8/8/6k1/1P6/8/8/7K b - - 0 1',
            side: 'w',
            squares: ['b4', 'c4', 'd4', 'e4', 'f4', 'b5', 'f5', 'b6', 'f6', 'b7', 'f7', 'b8', 'c8', 'd8', 'e8', 'f8'],
            say: 'Pion passé contre roi seul : imagine un **carré** entre le pion et sa case de promotion. Si le roi adverse peut entrer dans ce carré, il rattrape le pion.',
          },
          {
            say: 'Ici c\'est aux Noirs de jouer. Entre dans le carré pour rattraper le pion.',
            line: ['Kf5'],
            alt: ['Kf4', 'Kf6'],
            hint: 'Va vers la colonne f.',
            win: 'Ton roi est dans le carré : le pion ne passera pas.',
          },
          {
            fen: '8/8/8/6k1/1P6/8/8/7K w - - 0 1',
            say: 'Même position, mais c\'est **aux Blancs** de jouer. Le carré rétrécit quand le pion avance : pousse-le !',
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
        steps: [
          {
            fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',
            say: "Quand les deux rois se font face avec **une case entre eux**, on parle d'**opposition**. Celui qui doit jouer est obligé de céder le passage. En finale de pions, c'est souvent ce qui décide du résultat.",
          },
          {
            say: 'Les rois se font face et c\'est à toi de jouer. Utilise ton **coup de réserve** pour donner le trait aux Noirs.',
            line: ['e3'],
            hint: 'Ton pion peut avancer d\'une seule case.',
            win: 'Avec e3, c\'est aux Noirs de jouer : leur roi doit s\'écarter.',
          },
          {
            fen: '8/8/3k4/8/4K3/4P3/8/8 w - - 0 2',
            say: 'Les Noirs ont dû s\'écarter (1...Rd6). Avance ton roi du côté opposé pour gagner du terrain.',
            line: ['Kf5'],
            alt: ['Kd4', 'Kf4'],
            hint: 'Va sur la case que le roi noir ne surveille plus.',
            win: 'Ton roi gagne du terrain : il va escorter le pion jusqu\'à la promotion.',
          },
        ],
      },
      {
        id: 'fin-tour',
        title: 'Mater avec une tour',
        summary: 'Tour et roi contre roi.',
        steps: [
          {
            fen: '7k/8/6K1/8/8/8/8/R7 w - - 0 1',
            say: 'Avec tour et roi contre roi, on pousse le roi adverse vers un bord. Le mat arrive quand ton roi surveille les cases de fuite et que ta tour donne échec sur la rangée du bord.',
          },
          {
            say: 'Mate en un coup.',
            line: ['Ra8#'],
            mate: true,
            win: 'Mat ! Ton roi g6 surveille g7 et h7, la tour s\'occupe de la 8e rangée.',
          },
          {
            fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1',
            say: 'Ici les rois se font face (g6 et g8). Mate en un coup.',
            line: ['Ra8#'],
            mate: true,
            win: 'Encore la 8e rangée : le roi noir ne peut ni avancer ni s\'échapper.',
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
