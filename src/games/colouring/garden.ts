import { dot, face, heart, line, oval, pair, path, picture, rays, shine, turn } from './shapes'

export const butterfly = picture('butterfly', 'Butterfly',
  pair(side =>
    path(side + ' lower wing', 'M154 162C104 143 38 171 34 223C29 290 101 306 135 259Q156 231 154 162')
    + turn(-12, 88, 218, heart(side + ' lower heart', 88, 218, 52))
    + path(side + ' upper wing', 'M158 168C134 55 61 22 29 74C-5 130 43 190 85 177Q120 169 158 168')
    + turn(-20, 72, 113, heart(side + ' upper heart', 72, 113, 55))
    + line('M152 95C145 3 84 16 100 45C107 57 121 50 115 41', 5)
  ),
  path('Tail', 'M130 167Q119 258 160 272Q201 258 190 167'),
  path('Tummy', 'M133 142Q124 167 126 204Q160 221 194 204Q196 167 187 142'),
  oval('Face', 160, 125, 49, 46), face(160, 122, .94, 'laughing'),
)

export const ladybird = picture('ladybird', 'Ladybird',
  pair(side => line('M137 64Q125 35 99 39M52 138L29 122L17 130M51 193L20 202M73 242L46 263L32 260', 6)
    + dot(98, 38, 9)
    + path(side + ' wing', 'M160 113Q52 81 43 180C36 256 113 303 153 281Q167 240 160 113')
    + oval(side + ' top spot', 95, 168, 25) + oval(side + ' bottom spot', 110, 233, 23)),
  oval('Head', 160, 87, 71, 54), face(160, 79, 1.27),
)

export const daisy = picture('daisy', 'Happy daisy',
  line('M160 161Q150 211 163 267', 8),
  pair(side => path(side + ' leaf', 'M159 254Q80 280 60 210Q122 190 159 254')
    + line('M106 231Q133 237 155 254')),
  rays(8, 160, 115, n => oval('Petal ' + n, 160, 55, 31, 41)),
  oval('Flower centre', 160, 115, 52), face(160, 109, 1, 'laughing'),
  path('Pot', 'M101 248H219L213 284Q211 301 195 301H125Q109 301 107 284'),
  heart('Pot heart', 160, 274, 35),
)

export const bee = picture('bee', 'Bumblebee',
  turn(10, 160, 157,
    path('Back wing', 'M141 117C124 69 163 5 209 32C238 49 213 110 176 129')
    + path('Front wing', 'M102 135C43 60 90 1 126 35Q157 58 164 119')
    + path('Tail', 'M234 139Q260 161 303 166Q280 204 240 215')
    + oval('Back stripe', 190, 181, 78, 73)
    + path('Middle stripe', 'M156 112Q183 103 207 110C238 153 237 207 205 252Q178 258 145 244')
    + path('Front stripe', 'M102 140Q117 107 157 111Q210 176 160 249Q128 248 101 216')
    + line('M67 117Q45 77 25 85M92 108Q79 65 60 62', 5)
    + dot(25, 85, 8) + dot(60, 62, 8)
    + oval('Head', 92, 181, 74, 76) + face(86, 173, 1.34, 'laughing')),
  heart('Heart', 268, 59, 45), line('M103 277l-8 13M69 268l-12 12'),
)

export const snail = picture('snail', 'Garden snail',
  line('M58 122Q51 90 26 83M87 123Q94 84 114 72', 6), dot(25, 83, 10), dot(115, 72, 10),
  path('Foot', 'M58 163Q48 269 121 269H282Q318 261 280 246L136 172'),
  oval('Shell', 200, 151, 93, 96), oval('Inner shell', 207, 147, 58),
  oval('Shell centre', 207, 147, 25), shine(198, 138, 7),
  oval('Head', 77, 158, 60, 57), face(76, 151, 1.1),
  heart('Heart', 60, 47, 39),
)

export const caterpillar = picture('caterpillar', 'Caterpillar',
  path('Leaf', 'M13 249C47 183 172 197 306 248C224 311 99 315 13 249'),
  line('M61 255Q167 281 303 248M140 264L108 279M204 262L229 278'),
  [91, 151, 211, 265].map((x, i) => dot(x, [237, 214, 225, 238][i], 14, 15)).join(''),
  oval('Tail', 255, 205, 43), oval('Back', 208, 180, 45),
  oval('Middle', 149, 167, 52), oval('Chest', 95, 189, 54),
  line('M59 83Q52 52 33 43M91 79Q102 45 124 39', 5), dot(33, 43, 9), dot(124, 39, 9),
  oval('Head', 80, 119, 63, 61), face(80, 110, 1.23, 'laughing'),
  turn(14, 233, 66, heart('Heart', 233, 66, 59)),
)
