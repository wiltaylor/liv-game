import { dot, face, heart, line, oval, pair, path, picture, shine, star, turn } from './shapes'

export const iceCream = picture('ice-cream', 'Ice cream',
  path('Cone', 'M72 162H248L173 293Q160 311 147 293'),
  // Short waffle marks are decorative. The whole cone fills in one tap.
  line('M120 206l17 16m5 16 19 19m29-55 14 14M153 220l19-18m-5 45 17-18M159 279l12-12', 5),
  path('Bottom scoop', 'M80 193C11 196 38 100 98 100H221C294 105 300 205 244 192Q216 212 190 192Q162 215 133 192Q110 212 80 193'),
  path('Top scoop', 'M97 130C28 130 73 39 156 45C253 34 288 136 220 132Q193 155 161 133Q127 154 97 130'),
  line('M163 40Q181 12 199 14', 6),
  oval('Cherry', 156, 48, 30), shine(144, 39, 8),
  face(159, 100, 1),
  star('Star', 45, 60, 44), heart('Heart', 271, 70, 43),
)

export const cupcake = picture('cupcake', 'Cupcake',
  path('Wrapper', 'M55 158H265L240 259Q236 285 213 285H107Q84 285 80 259'),
  path('Middle stripe', 'M114 170H206L197 285H123'),
  path('Icing', 'M72 196C13 186 28 121 76 119Q50 84 116 78Q100 54 162 20C157 85 257 52 248 118C315 141 276 217 229 197Q202 218 162 196Q129 220 100 197Q90 202 72 196'),
  path('Icing swirl', 'M76 118Q50 84 116 78Q100 54 162 20C157 85 257 52 248 118Q211 103 171 118Q116 134 76 118'),
  line('M116 78Q148 91 179 76'),
  face(160, 153, 1.27, 'laughing'), heart('Heart', 160, 247, 48),
  oval('Left sweet', 57, 56, 19), oval('Right sweet', 262, 59, 22),
)

export const balloons = picture('balloons', 'Balloons',
  line('M74 178Q98 203 149 241Q167 258 142 295M163 145Q176 185 162 241L174 302M255 179Q243 214 173 239Q135 248 119 286'),
  turn(-19, 80, 121, oval('Left balloon', 80, 121, 62, 73), star('Star', 80, 126, 59)),
  turn(21, 241, 120, oval('Right balloon', 241, 120, 62, 73), heart('Heart', 241, 127, 59)),
  oval('Middle balloon', 161, 90, 68, 77), face(161, 92, 1.23, 'laughing'),
  pair(side => path(side + ' bow', 'M160 239Q90 167 91 232Q88 306 160 254')),
  oval('Knot', 160, 244, 20),
)

export const kite = picture('kite', 'Kite',
  line('M119 235C105 299 234 318 249 233Q259 186 288 162'),
  turn(18, 160, 133,
    pair(side => path(side + ' top', 'M160 16L160 110H44')
      + path(side + ' bottom', 'M44 110H160V250')),
    heart('Heart', 160, 113, 74)),
  turn(17, 177, 283,
    path('First bow', 'M177 280Q221 230 218 273Q226 324 177 289Q127 323 133 274Q132 234 177 280')),
  turn(-42, 258, 208,
    path('Second bow', 'M258 207Q305 164 298 211Q294 253 258 216Q215 251 213 205Q210 163 258 207')),
  star('Star', 43, 218, 44),
)

export const crown = picture('crown', 'Royal crown',
  path('Crown', 'M26 106Q94 199 160 51Q226 199 294 106L257 260H63'),
  pair(side => oval(side + ' pearl', 40, 100, 25)
    + oval(side + ' jewel', 94, 186, 21)),
  star('Top star', 160, 60, 75),
  path('Diamond', 'M160 112L198 161L160 215L122 161'),
  path('Band', 'M62 224Q160 244 258 224Q273 221 272 239L266 260Q265 272 254 273Q160 297 66 273Q54 272 54 260L48 239Q47 221 62 224'),
  pair(() => line('M86 29v27M72 43h28')),
)

export const strawberry = picture('strawberry', 'Strawberry',
  path('Berry', 'M160 81C16 29 2 169 96 254Q161 327 223 254C320 157 297 26 160 81'),
  path('Stem', 'M137 94Q111 19 171 23Q186 48 179 90'),
  pair(side => path(side + ' leaf', 'M160 81Q89 22 43 67Q76 109 138 105')
    + path(side + ' side leaf', 'M160 82Q79 74 76 135Q141 141 160 82')),
  path('Centre leaf', 'M160 75Q123 104 160 145Q197 104 160 75'),
  face(160, 179, 1.49, 'laughing'),
  pair(() => dot(84, 156, 4, 7) + dot(117, 230, 4, 7) + dot(142, 254, 4, 7)),
  turn(-14, 45, 33, heart('Heart', 45, 33, 39)),
  line('M266 31v30M251 46h30'),
)
