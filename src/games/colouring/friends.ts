import { dot, eye, face, heart, line, oval, pair, path, picture, shine, turn } from './shapes'

export const parrot = picture('parrot', 'Cheeky Parrot',
  path('Long tail', 'M175 211Q206 257 282 292Q290 222 228 167'),
  path('Short tail', 'M171 213Q172 270 233 302Q247 244 207 198'),
  path('Perch', 'M37 241Q17 244 23 258Q26 269 43 265L258 246Q277 242 272 231Q270 220 258 222'),
  path('Leaf', 'M66 236Q5 229 16 182Q65 178 66 236'), line('M40 205L65 237'),
  oval('Tummy', 155, 174, 84, 76),
  path('Head', 'M71 141C42 69 99 15 163 38Q167 24 199 16L194 44Q211 35 230 40L210 61Q238 98 207 148Q136 184 71 141'),
  path('Cheek', 'M71 141Q43 98 75 74C110 47 154 69 154 107Q154 147 112 156Q82 153 71 141'),
  eye(106, 103, 16), dot(132, 127, 11, 7, '#ff9fa7'),
  path('Beak', 'M73 113Q14 105 23 168Q61 175 85 144Q71 133 73 113'), line('M24 151Q51 157 65 143'),
  path('Wing', 'M157 187C150 133 215 111 248 157Q267 182 291 197Q289 213 266 214Q265 233 235 226Q222 242 200 228Q166 222 157 187'),
  path('Wing stripe', 'M158 188C145 142 202 111 238 145Q216 203 158 188'),
  line('M108 242q-2 15-10 15M122 242q-2 15-10 15M156 242q-2 11-9 11M170 240q-2 12-9 12', 6),
)

export const koala = picture('koala', 'Koala',
  pair(side =>
    oval(side + ' ear', 67, 102, 54) + oval(side + ' inner ear', 64, 103, 32)
    + oval(side + ' arm', 78, 230, 39, 45)),
  path('Head', 'M50 157C50 71 103 55 123 53L113 36Q136 35 151 51L167 26L183 51C245 52 274 98 270 157C269 273 49 265 50 157'),
  pair(() => eye(104, 143, 11) + dot(98, 169, 15, 9, '#ff9fa7')),
  oval('Nose', 160, 163, 26, 33), shine(151, 151, 7), line('M146 210Q160 224 174 210', 5),
  path('Branch', 'M24 246Q164 263 292 239Q310 239 306 267Q177 299 20 275Q5 258 24 246'),
  pair(side => oval(side + ' hand', 99, 256, 28, 27) + line('M88 266v12M100 267v15M112 265v14', 3.5)),
)

export const cat = picture('cat', 'Kitten',
  path('Tail', 'M227 260C322 250 308 138 267 169C253 184 285 216 211 214'),
  oval('Body', 144, 215, 82, 74),
  path('Head', 'M56 93L57 35Q59 15 77 31L113 57Q145 52 176 57L216 30Q232 19 232 37L233 95C273 224 19 228 56 93'),
  path('Left ear', 'M75 57L104 77L74 95'), path('Right ear', 'M213 57L185 77L215 95'),
  eye(104, 123, 11), eye(184, 123, 11),
  dot(144, 137, 9, 6), line('M144 139C144 161 124 157 123 148M144 139C144 161 164 157 165 148M68 134L28 123M68 146L23 154M220 134L260 123M220 146L265 154'),
  heart('Heart', 144, 220, 40),
  oval('Left paw', 90, 264, 37, 29), oval('Right paw', 189, 264, 37, 29),
  oval('Ball of wool', 255, 255, 44), line('M216 236Q261 234 263 297M223 226Q275 219 279 291M269 240L291 232M276 253L298 249', 3.6),
)

export const bunny = picture('bunny', 'Bunny and carrot',
  pair(side => turn(-16, 103, 87,
    oval(side + ' ear', 103, 87, 40, 76) + oval(side + ' inner ear', 103, 87, 21, 52))),
  oval('Head', 160, 177, 104, 84),
  face(160, 161, 1.62), dot(160, 169, 8, 6),
  path('Carrot leaves', 'M189 231C210 189 214 172 237 179Q253 182 245 203C262 186 292 192 280 214Q294 242 212 247'),
  path('Carrot', 'M207 252Q208 269 181 277Q41 319 50 282Q91 223 166 208Q195 203 207 252'),
  line('M129 220l10 18M103 268l9 17M168 259l8 17'),
  oval('Left paw', 68, 232, 31, 29), oval('Right paw', 242, 261, 31, 29),
)

export const puppy = picture('puppy', 'Puppy',
  path('Collar', 'M67 201Q160 170 253 201L241 266Q160 291 79 266'),
  heart('Name tag', 160, 272, 54),
  oval('Head', 160, 137, 113, 103),
  pair(side => path(side + ' floppy ear', 'M115 42C60 5 -4 92 23 151Q52 194 76 145Q83 93 115 42')),
  oval('Eye patch', 207, 129, 35, 41),
  pair(() => eye(113, 129, 11)), oval('Tongue', 160, 220, 24, 30),
  path('Muzzle', 'M160 154C92 126 72 227 134 219Q154 216 160 205Q167 217 186 219C248 227 228 126 160 154'),
  line('M160 184v22'), dot(160, 176, 20, 13), shine(154, 172, 4),
  pair(() => dot(110, 185, 3) + dot(120, 178, 3) + dot(122, 193, 3)),
)

export const bear = picture('bear', 'Teddy bear',
  pair(side => oval(side + ' ear', 71, 60, 45) + oval(side + ' inner ear', 67, 55, 25)
    + turn(24, 76, 211, oval(side + ' arm', 76, 211, 35, 53))),
  oval('Tummy', 160, 224, 79, 70),
  pair(side => turn(-27, 78, 255, oval(side + ' foot', 78, 255, 43, 49)
    + oval(side + ' sole', 78, 255, 23, 26))),
  oval('Head', 160, 112, 98, 82), pair(() => eye(120, 108, 9)),
  oval('Muzzle', 160, 145, 43, 31), dot(160, 134, 13, 9), shine(156, 131, 3),
  line('M160 136v14M145 150q15 16 30 0'), heart('Heart', 160, 239, 68),
)
