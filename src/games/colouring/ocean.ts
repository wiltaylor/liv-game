import { dot, eye, face, heart, line, oval, pair, path, picture, shine, star, turn } from './shapes'

function bubble(n: number, x: number, y: number, r: number) {
  return oval('Bubble ' + n, x, y, r) + shine(x - .28 * r, y - .37 * r, r * .27)
}

export const fish = picture('fish', 'Bubble fish',
  path('Top fin', 'M90 108C130 21 259 33 206 65L187 113'),
  path('Bottom fin', 'M119 225Q185 302 209 279L187 220'),
  path('Tail', 'M211 174C264 98 321 97 292 171C321 241 268 249 211 174'),
  line('M264 173l20-1'),
  path('Body', 'M61 173C61 67 178 57 242 173C178 290 61 275 61 173'),
  path('Stripe', 'M107 94Q151 143 107 251Q129 257 155 244Q198 153 155 101Q128 89 107 94'),
  path('Head', 'M107 94Q156 155 107 251C-3 241 -3 103 107 94'),
  eye(72, 153, 15), dot(86, 181, 12, 7, '#ff9fa7'), line('M28 181Q41 202 61 188'),
  turn(-10, 159, 180, path('Side fin', 'M129 178Q194 126 188 181Q181 220 129 178')),
  bubble(1, 47, 58, 24), bubble(2, 259, 53, 29), bubble(3, 266, 262, 23),
)

export const whale = picture('whale', 'Whale',
  path('Water spray', 'M111 118C116 77 56 91 63 55Q73 32 104 59Q101 11 130 20Q153 24 131 60Q180 24 181 62C183 86 131 73 128 118'),
  path('Tail', 'M228 207L240 143C182 133 186 66 207 71Q245 78 254 107Q264 77 293 78Q314 85 282 128L265 141L260 202'),
  path('Back', 'M25 197C18 120 92 78 153 107C203 130 191 195 254 157Q282 139 270 183Q245 277 130 270Q30 263 25 197'),
  path('Belly', 'M26 207Q72 249 167 228Q245 212 271 176Q258 268 151 277Q42 284 26 207'),
  line('M29 210Q53 230 84 204', 5), eye(81, 165, 13), dot(103, 189, 13, 8, '#ff9fa7'),
  path('Flipper', 'M130 207C117 261 187 269 190 246Q194 217 158 211'),
)

export const turtle = picture('turtle', 'Sea turtle',
  turn(-21, 160, 160,
    pair(side => path(side + ' front flipper', 'M105 113Q26 89 14 169Q6 208 52 176L100 167')
      + path(side + ' back flipper', 'M108 212Q61 242 86 275Q123 280 142 233')),
    path('Tail', 'M116 238Q126 282 160 310Q194 282 204 238'),
    oval('Head', 160, 76, 61, 57), face(160, 66, 1.15),
    oval('Shell rim', 160, 181, 96, 87),
    path('Top shell', 'M86 168Q91 117 160 115Q229 117 234 168L160 194'),
    path('Left shell', 'M86 168L160 191L119 236Q80 217 86 168'),
    path('Bottom shell', 'M119 236L160 191L201 236Q160 259 119 236'),
    path('Right shell', 'M234 168L160 191L201 236Q240 217 234 168'),
    path('Shell centre', 'M160 145L201 161L194 202L160 220L126 202L119 161'),
  ),
)

export const crab = picture('crab', 'Crab',
  pair(side => line('M85 207Q34 201 19 231M99 225Q64 228 48 258M121 234Q97 252 94 276', 9)
    + path(side + ' arm', 'M93 160Q59 164 51 104L25 109Q16 184 83 207')
    + path(side + ' claw', 'M84 123Q25 158 14 90Q7 50 35 31L55 79L77 36Q119 69 84 123')
    + line('M129 136L121 103', 8)
    + oval(side + ' eye', 122, 100, 28) + eye(121, 100, 10)),
  oval('Body', 160, 189, 100, 65),
  line('M132 168Q161 207 188 168', 6),
  pair(() => dot(107, 183, 12, 7, '#ff9fa7')),
  heart('Heart', 160, 221, 42),
)

export const octopus = picture('octopus', 'Octopus',
  pair(side => path(side + ' back arm', 'M125 177C75 235 48 134 20 170C-12 214 89 272 135 214')
    + path(side + ' side arm', 'M136 196C90 247 59 192 39 230C18 268 109 293 145 226')
    + path(side + ' middle arm', 'M147 199Q148 242 107 244C65 247 79 312 131 287Q166 277 166 223')
    + path(side + ' front arm', 'M152 207C91 309 155 311 160 271L160 222')),
  oval('Head', 160, 136, 106, 96), face(160, 144, 1.75, 'laughing'),
  turn(-19, 104, 69, star('Star', 104, 69, 56)),
  bubble(1, 42, 98, 20), bubble(2, 262, 49, 23),
)

export const boat = picture('boat', 'Sailing boat',
  line('M159 38V235', 8),
  path('Flag', 'M160 22L244 45L160 65'),
  path('Small sail', 'M138 62L39 192Q92 179 138 190'),
  path('Big sail', 'M181 79Q245 103 283 193Q228 177 180 193Q205 147 181 79'),
  path('Hull', 'M24 206H296L251 269H71'),
  oval('Porthole 1', 94, 235, 17), oval('Porthole 2', 160, 235, 17), oval('Porthole 3', 226, 235, 17),
  path('Sea', 'M14 261Q51 233 87 261Q124 286 160 261Q196 233 233 261Q269 286 306 261L306 290Q269 315 233 290Q196 262 160 290Q124 315 87 290Q51 262 14 290'),
  oval('Sun', 57, 62, 34), face(57, 59, .64),
)
