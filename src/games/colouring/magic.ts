import { box, dot, eye, face, heart, line, oval, pair, path, picture, rays, star, turn } from './shapes'

export const unicorn = picture('unicorn', 'Unicorn',
  path('Flowing mane', 'M165 92C311 49 308 168 282 195C333 239 274 310 149 272L115 178'),
  path('Middle curl', 'M197 104C270 84 300 154 255 190C214 219 263 259 279 251Q269 292 185 274L141 195'),
  path('Neck', 'M132 141L225 141Q185 236 217 277Q131 315 109 265L112 189'),
  path('Ear', 'M175 106Q188 42 229 37Q257 92 209 139'),
  path('Horn', 'M124 115L79 24Q73 10 90 18L177 90'),
  line('M102 68L126 49'),
  path('Head', 'M206 149C211 75 113 60 86 127L40 172C-11 231 72 263 127 222Q179 220 206 149'),
  path('Nose', 'M52 160Q107 160 110 231C50 269 -6 213 52 160'),
  dot(56, 190, 6), line('M46 222Q68 232 79 207', 5),
  eye(131, 150, 13), dot(149, 177, 14, 9, '#ff9fa7'),
  path('Fringe', 'M208 116C192 56 129 47 109 98Q93 133 68 115C75 168 154 126 164 109Q186 125 208 116'),
  turn(12, 220, 107, star('Hair clip', 220, 107, 50)),
  star('Sparkle', 40, 87, 40),
)

export const castle = picture('castle', 'Magic castle',
  box('Keep', 108, 106, 104, 154),
  path('Keep roof', 'M88 119L160 26L232 119'),
  heart('Roof heart', 160, 88, 35),
  pair(side => box(side + ' tower', 25, 142, 76, 139, 7)
    + path(side + ' roof', 'M11 151L63 68L111 151')
    + box(side + ' window', 44, 175, 38, 54, 17)),
  path('Wall', 'M91 278V166H124V186H143V166H177V186H196V166H229V278'),
  path('Door', 'M127 278V242A33 33 0 0 1 193 242V278'),
  dot(177, 249, 5),
  box('Grass', 15, 267, 290, 36, 16),
  line('M161 26V12', 4.6), path('Flag', 'M161 12L232 30L161 50'),
)

export const dinosaur = picture('dinosaur', 'Dinosaur',
  path('Tail spike', 'M68 197Q47 153 26 182L16 221L77 249'),
  path('Back spike', 'M79 176Q59 102 120 125L150 169'),
  path('Neck spike', 'M132 119Q77 56 141 64L179 88'),
  path('Back leg', 'M92 198L143 213L136 300H84Q65 275 94 262'),
  path('Front leg', 'M180 210L223 206L230 300H175Q160 277 184 266'),
  path('Body', 'M15 196Q44 217 72 176Q100 138 141 142L167 77L242 124Q253 239 185 254C112 276 12 256 15 196'),
  oval('Big spot', 120, 192, 27), oval('Little spot', 178, 214, 18),
  path('Head', 'M147 140C117 78 162 22 214 37Q260 41 262 90C320 94 316 158 262 166Q163 189 147 140'),
  eye(201, 92, 12), dot(273, 116, 5), dot(184, 124, 12, 8, '#ff9fa7'),
  line('M222 135Q240 157 265 141', 5),
  turn(-16, 60, 61, heart('Heart', 60, 61, 46)),
)

export const moon = picture('moon', 'Sleepy moon',
  path('Moon', 'M213 229C52 218 88 52 160 26C-8 6 -37 280 151 283Q247 281 277 185Q252 221 213 229'),
  turn(18, 68, 148, face(68, 148, .74, 'sleepy')),
  star('Big star', 193, 119, 114), face(193, 117, .67, 'happy'),
  star('Little star', 267, 53, 49), star('Bottom star', 255, 269, 55),
  line('M207 19v21M197 29h20M281 120v21M270 131h22M49 254v28M35 268h28'),
)

export const cottage = picture('cottage', 'Toadstool house',
  path('House', 'M74 134Q82 193 53 256Q47 293 159 290Q277 295 266 258Q239 210 246 134'),
  path('Chimney', 'M227 98V22H272V122'),
  path('Roof', 'M29 157C-15 117 93 15 155 17C234 11 327 134 289 155Q257 177 224 156Q195 179 160 155Q128 181 93 156Q61 176 29 157'),
  oval('Left spot', 82, 110, 27), oval('Top spot', 156, 65, 30), oval('Right spot', 234, 116, 22),
  path('Door', 'M125 289V237Q126 202 160 202Q194 202 195 237L195 289'),
  heart('Door heart', 160, 235, 36), dot(181, 263, 5),
  pair(side => oval(side + ' window', 97, 204, 20)
    + path(side + ' bush', 'M19 283Q7 256 30 250Q27 226 52 230Q73 229 76 248Q107 241 109 265Q115 295 69 291Q20 298 19 283')),
)

export const rainbow = picture('rainbow', 'Rainbow',
  rays(8, 160, 69, () => line('M160 15v10', 5)),
  oval('Sun', 160, 68, 38), face(160, 63, .71),
  ['Outer band', 'Second band', 'Third band', 'Inner band'].map((name, i) => {
    const r = 140 - i * 29
    return path(name, `M${160 - r} 239a${r} ${r} 0 0 1 ${2*r} 0h-29a${r-29} ${r-29} 0 0 0 ${-2*(r-29)} 0`)
  }).join(''),
  pair(side => path(side + ' cloud', 'M41 279C2 277 3 228 33 222C36 180 97 174 107 214C159 205 168 280 119 280')
    + face(78, 243, 1)),
)
