import { box, dot, face, line, oval, pair, path, picture, shine, star, turn } from './shapes'

function wheel(n: number, x: number, y: number, r = 41) {
  return oval('Tyre ' + n, x, y, r) + oval('Wheel ' + n, x, y, r * .52)
}

export const car = picture('car', 'Little car',
  path('Car', 'M45 159Q61 70 124 70H168Q227 70 247 147Q308 147 305 202Q305 234 277 234H45Q16 234 16 201Q16 165 45 159'),
  path('Back window', 'M76 147Q90 94 124 94H136V147'),
  path('Front window', 'M157 94H168Q207 94 220 147H157'),
  line('M140 169h23'),
  oval('Headlight', 276, 180, 16), shine(271, 174, 5),
  wheel(1, 83, 229), wheel(2, 231, 229),
  turn(12, 261, 82, star('Star', 261, 82, 47)),
  line('M39 132H16M56 106H30M66 81H52', 5),
)

export const train = picture('train', 'Choo choo',
  oval('Steam puff 1', 271, 67, 22), oval('Steam puff 2', 213, 43, 19),
  box('Cab', 40, 75, 110, 144, 12), box('Cab roof', 23, 49, 144, 36, 17),
  box('Window', 64, 106, 62, 60, 12),
  path('Chimney', 'M198 143L183 88H250L233 143'),
  box('Engine', 148, 131, 123, 90, 22), box('Engine stripe', 210, 132, 35, 85, 7),
  path('Bumper', 'M242 191L305 237V265H235'),
  box('Running board', 19, 194, 256, 38, 12),
  wheel(1, 101, 227, 55), wheel(2, 229, 235, 40),
  line('M17 284H301', 6),
)

export const rocket = picture('rocket', 'Rocket',
  turn(24, 160, 160,
    path('Outer flame', 'M108 205Q93 255 160 309Q227 255 212 205'),
    path('Inner flame', 'M135 218Q125 245 160 273Q195 245 185 218'),
    pair(side => path(side + ' fin', 'M112 118Q37 157 62 252L130 196')),
    path('Body', 'M160 11Q56 85 113 217L207 217Q264 85 160 11'),
    path('Nose', 'M160 11Q119 40 105 87Q160 111 215 87Q201 41 160 11'),
    oval('Window rim', 160, 152, 43), oval('Window', 160, 152, 24), shine(152, 145, 7),
  ),
  star('Left star', 65, 64, 56), star('Right star', 278, 219, 46),
  line('M264 143v24M252 155h24M177 278v17M168 287h18', 4.5),
)

export const balloon = picture('balloon', 'Hot air balloon',
  pair(() => line('M94 186L126 262M133 196L145 255', 5)),
  path('Left panel', 'M160 17C14 17 28 152 127 222L160 222'),
  path('Right panel', 'M160 17C306 17 292 152 193 222L160 222'),
  path('Middle panel', 'M160 17C79 50 101 136 143 222H177C219 136 241 50 160 17'),
  box('Band', 108, 187, 104, 43, 19),
  path('Basket', 'M112 249H208L200 284Q198 301 182 301H138Q122 301 120 284'),
  face(160, 111, 1.03),
  star('Left star', 43, 207, 48), star('Right star', 270, 67, 48),
)

export const plane = picture('plane', 'Aeroplane',
  turn(-14, 160, 160,
    path('Back wing', 'M144 127L85 46Q141 25 202 129'),
    path('Tail', 'M40 153L24 74Q59 54 93 130'),
    path('Body', 'M42 126H220Q290 126 302 175Q300 208 237 210H124Q66 210 29 168Q9 134 42 126'),
    oval('First window', 107, 159, 18), oval('Second window', 161, 159, 18),
    path('Pilot window', 'M220 126Q274 125 296 162L234 162Q215 162 220 126'),
    path('Front wing', 'M154 186L85 273Q142 309 210 187'),
    line('M273 184Q289 194 297 183'),
  ),
  star('Star', 244, 52, 50), line('M38 240H14M70 261H39M51 283H25'),
)

export const digger = picture('digger', 'Digger',
  path('Boom', 'M131 116L196 49Q210 37 226 54L284 173L250 191L199 98L159 171'),
  oval('Pivot', 209, 66, 23), dot(209, 66, 5),
  path('Bucket', 'M254 159L299 172Q317 248 229 239L205 229L238 196'),
  box('Cab', 36, 68, 118, 135, 18), box('Window', 57, 90, 76, 66, 10),
  box('Body', 15, 171, 171, 67, 16),
  line('M42 190v21M58 190v21M74 190v21', 5),
  box('Track', 20, 213, 181, 69, 34),
  oval('Back wheel', 61, 247, 20), oval('Front wheel', 159, 247, 20),
  line('M25 289H296', 5),
)
