/* Everything that can turn up in a case: people, rooms, tools, hiding places, treasures, gadgets.
   Text placeholders: {in} = "in the library", {doing} = what they say they were doing, {other}/{x} = another guest, {oHe}/{ohe}/{ohim} = that
   other guest's pronouns, {t} = the stolen treasure, {name} = a guest's name, {they}/{them}/{their} = that guest's pronouns.

   What happens every night, so the clues never contradict each other:
     supper   the thief borrows a tool; somebody called the Magpie wires a clockwork timer to the fuse box
              (on the first night it's already there: that one runs for two days, and was wound when all eight guests were at lunch)
     9.00     the timer cuts every light in the house
     9.01     the thief opens the case, crosses the hall and hides the treasure
     9.05     the lights come back; half the house runs to the music room, and the thief gets rid of whatever they touched
     9.30     Tess arrives */
(function (root) {
  const ROOMS = {
    hall:         { name: 'Grand Hall',   the: 'the hall', in: 'in the hall',         level: 'ground' },
    gallery:      { name: 'Music Room',   the: 'the music room', in: 'in the music room',   level: 'ground' },
    kitchen:      { name: 'Kitchen',      the: 'the kitchen', in: 'in the kitchen',      level: 'ground' },
    library:      { name: 'Library',      the: 'the library', in: 'in the library',      level: 'up' },
    study:        { name: 'Study',        the: 'the study', in: 'in the study',        level: 'up' },
    attic:        { name: 'Attic',        the: 'the attic', in: 'up in the attic',     level: 'up' },
    conservatory: { name: 'Glasshouse',   the: 'the glasshouse', in: 'out in the glasshouse', level: 'out' },
    boathouse:    { name: 'Boathouse',    the: 'the boathouse', in: 'down in the boathouse', level: 'out' },
  };

  /* What the room itself says about nine o'clock, when the lights went out. `pair` is for two people. */
  const STATES = {
    hall: { spot: 'phone',
      empty: 'You pick up the telephone and ask the operator. “I rang you at nine sharp, dear. I let it ring twelve times. No answer.” So nobody was in the hall to pick up.',
      occupied: 'You pick up the telephone and ask the operator. “I rang you at nine sharp, dear. Somebody answered on the first ring, and we were still chatting at ten past. I couldn’t say who. The line crackles so in a storm.” So somebody was standing right here.',
      pair: 'You pick up the telephone and ask the operator. “I rang you at nine sharp, dear. There were two of them, sharing the receiver, and we were still chatting at ten past. I couldn’t say who. The line crackles so in a storm.” So two people were standing right here.',
      unclear: 'You pick up the telephone and ask the operator. “Couldn’t tell you, dear. The line was down from nine till half past.” No help there.',
      passed: 'You pick up the telephone and ask the operator. “I rang you at nine, dear, and got no answer. A few minutes later I tried again. Somebody knocked the receiver off, breathed at me and hung up.” So somebody stopped here, but not for long.' },
    library: { spot: 'teatable',
      empty: 'The reading lamp is stone cold and full to the brim with oil. The library was dark and empty at nine.',
      occupied: 'The reading candle is marked by the hour. It burned from half past eight to half past nine. Somebody was in here the whole time.',
      pair: 'Two reading candles, both marked by the hour. Both burned from half past eight to half past nine. Two people were in here the whole time.',
      unclear: 'A cold cup of tea. It could have been poured at any time tonight.',
      passed: 'The reading candle is marked by the minute. It was lit a few minutes after nine, and pinched out again almost at once. Somebody came in, did something quickly and left.' },
    kitchen: { spot: 'table',
      empty: 'The kitchen slate reads “Floor mopped ten to nine. KEEP OFF till quarter past.” The dried suds don’t have a single footprint in them.',
      occupied: 'The kitchen slate reads “9.00, one cocoa.” The mug beside it is still faintly warm. Somebody was here.',
      pair: 'The kitchen slate reads “9.00, two cocoas.” Both of the mugs beside it are still faintly warm. Two people were here.',
      unclear: 'The kitchen slate has been wiped clean. It tells you nothing about nine o’clock.',
      passed: 'The kitchen slate reads “Floor mopped ten to nine. KEEP OFF till quarter past.” One line of footprints goes in through the suds, and the same line comes straight out.' },
    conservatory: { spot: 'bench',
      empty: 'The night lilies open at nine and shed yellow pollen over everything. The bench is covered in it, end to end. Nobody was sitting out here at nine.',
      occupied: 'The night lilies open at nine and shed yellow pollen over everything. The bench is covered in it, except for one clean patch, exactly the shape of a person.',
      pair: 'The night lilies open at nine and shed yellow pollen over everything. The bench is covered in it, except for two clean patches, side by side. Two people were out here.',
      unclear: 'The night lilies shed yellow pollen at nine, but a window has blown open and the draught has swept it all away. No help here.',
      passed: 'The night lilies open at nine and shed yellow pollen over everything. The bench is covered in it, end to end, but a trail of smudges comes in from the door and goes straight out again. Nobody sat down. Somebody hurried through.' },
    study: { spot: 'dictaphone',
      empty: 'The dictating machine was left running. At nine you hear the clock strike in an empty room, and then a long, long nothing.',
      occupied: 'The dictating machine was left running. As the clock strikes nine, somebody in the room sneezes and says “Bother.” There’s too much crackle to tell whose voice it is.',
      pair: 'The dictating machine was left running. The clock strikes nine, and two people go on talking straight through it. There’s too much crackle to tell whose voices they are.',
      unclear: 'The dictating machine ran out of wax before nine. Whatever happened here, it missed it.',
      passed: 'The dictating machine was left running. Nine strikes in an empty room. Some minutes later the door opens, something bumps, somebody breathes out, and the door shuts again.' },
    attic: { spot: 'cot',
      empty: 'The dust sheet on the cot hasn’t a crease in it, and the candle beside it was never lit. Nobody was sitting up here at nine.',
      occupied: 'The dust sheet on the cot has been sat on, and the candle beside it has burned down past the nine o’clock notch. Somebody was up here.',
      pair: 'The dust sheet on the cot has two dents in it, side by side, and the candle has burned down past the nine o’clock notch. Two people were up here.',
      unclear: 'The cat has rolled all over the cot. If the dust sheet had anything to say, it’s gone.',
      passed: 'The dust sheet on the cot is smooth. But there are fresh footprints on the floor, and a blob of candle wax that’s still soft. A little after nine somebody came up the ladder, turned round and went straight back down.' },
    boathouse: { spot: 'crate',
      empty: 'The tide gauge on the post. At nine the water was a foot over the boards. Nobody was standing down here.',
      occupied: 'The lantern on the crate has a clockwork meter. It was lit at half past eight and put out at half past nine. Somebody was here with it.',
      pair: 'Two lanterns on the crate, each with a clockwork meter. Both were lit at half past eight and put out at half past nine. Two people were here with them.',
      unclear: 'The lantern’s clockwork meter has jammed. No help tonight.',
      passed: 'The lantern on the crate has a clockwork meter. It ran for just two minutes, a little after nine. Somebody came and went in a hurry.' },
  };

  /* Hotspots: [x, y, w, h] on a 1600 × 900 scene. */
  const SPOTS = {
    hall: {
      phone:    { kind: 'state', label: 'Telephone', box: [196, 455, 66, 76] },
      clock:    { kind: 'hide', label: 'Grandfather clock', box: [350, 140, 148, 531] },
      umbrella: { kind: 'slot', label: 'Umbrella stand', box: [994, 451, 86, 218], near: 'behind the umbrella stand', dud: 'Three umbrellas and a croquet mallet. All bone dry, all innocent.' },
      coats:    { kind: 'tool', tool: 'hatpin', label: 'Coat stand', box: [1058, 256, 176, 420] },
      rug:      { kind: 'level', label: 'Hall rug', box: [250, 746, 892, 132] },
      count:    { kind: 'count', label: 'Chandelier', box: [586, 0, 325, 186], text: 'An iron chandelier, with as many candles alight as the draught has left it.' },
    },
    gallery: {
      case:     { kind: 'mark', label: 'Display case', box: [688, 323, 268, 358] },
      horn:     { kind: 'hide', label: 'Gramophone', box: [141, 294, 195, 384] },
      curtain:  { kind: 'slot', label: 'Curtains', box: [311, 0, 142, 650], near: 'behind the curtain', dud: 'You sweep the curtain aside. A moth looks back at you, offended.' },
      painting: { kind: 'slot', label: 'Portrait', box: [1220, 88, 191, 231], near: 'behind the portrait', dud: 'The first Lady Gullwick. The eyes really do follow you, but that’s just good painting.' },
      piano:    { kind: 'puzzle', puzzle: 'piano', label: 'Piano', box: [1129, 276, 369, 427], dud: 'The piano is in perfect tune and hiding nothing at all.' },
    },
    kitchen: {
      table:    { kind: 'state', label: 'Kitchen slate', box: [574, 536, 163, 81] },
      kettle:   { kind: 'hide', label: 'Big copper kettle', box: [610, 383, 125, 108] },
      sink:     { kind: 'slot', label: 'Sink', box: [1004, 308, 237, 357], near: 'under the sink', dud: 'Dishwater, a wooden spoon and one very surprised spider.' },
      mat:      { kind: 'slot', label: 'Coal scuttle', box: [276, 549, 89, 123], near: 'in the coal scuttle', dud: 'Coal. You now have coal on your cuffs too.' },
      icebox:   { kind: 'tool', tool: 'icepick', label: 'Ice box', box: [1235, 296, 243, 373] },
      count:    { kind: 'count', label: 'Pickle jars', box: [104, 254, 280, 68], text: 'Jars of pickled eggs, labelled by year. Best not to open one.' },
    },
    library: {
      teatable: { kind: 'state', label: 'Reading table', box: [1016, 450, 146, 112] },
      atlas:    { kind: 'hide', label: 'Giant atlas', box: [389, 365, 137, 157] },
      ladder:   { kind: 'slot', label: 'Library ladder', box: [159, 7, 158, 676], near: 'at the top of the library ladder', dud: 'You climb up and find “Moths of the North, Volume 9”. No one has ever borrowed it.' },
      hearth:   { kind: 'tool', tool: 'poker', label: 'Fireside irons', box: [972, 528, 64, 138] },
      basket:   { kind: 'puzzle', puzzle: 'letter', label: 'Waste basket', box: [1360, 622, 103, 96], dud: 'Orange peel and an unfinished crossword. Seven across is “alibi”.' },
      count:    { kind: 'count', label: 'Storm painting', box: [606, 101, 318, 205], text: '“The Wreck of the Patience”, in oils. Gulls wheel over the waves.' },
    },
    study: {
      dictaphone: { kind: 'state', label: 'Dictating machine', box: [1169, 418, 110, 110] },
      globe:    { kind: 'hide', label: 'Standing globe', box: [88, 384, 214, 310] },
      typewriter: { kind: 'slot', label: 'Typewriter', box: [630, 451, 119, 99], near: 'behind the typewriter', dud: 'Someone has typed “the quick brown fox” eleven times. The fox is not a suspect.' },
      cabinet:  { kind: 'slot', label: 'Filing cabinet', box: [1316, 337, 156, 329], near: 'at the back of the filing cabinet', dud: 'Filed under S for “Sandwich, emergency”. You leave it where it is.' },
      keys:     { kind: 'tool', tool: 'key', label: 'Key board', box: [1093, 196, 185, 153] },
      desk:     { kind: 'puzzle', puzzle: 'code', label: 'Locked drawer', box: [806, 562, 122, 58], dud: 'It isn’t locked tonight, only stiff. Paper clips, and a very old toffee.' },
      count:    { kind: 'count', label: 'Stacked ledgers', box: [476, 420, 96, 132], text: 'A tower of household ledgers, waiting to be balanced in both senses.' },
    },
    attic: {
      cot:      { kind: 'state', label: 'Old cot', box: [1022, 468, 384, 235] },
      bath:     { kind: 'hide', label: 'Tin bath under the leak', box: [515, 584, 348, 153] },
      mirror:   { kind: 'slot', label: 'Tall mirror', box: [401, 280, 177, 389], near: 'behind the tall mirror', dud: 'Just you, looking suspicious.' },
      dummy:    { kind: 'slot', label: 'Dressmaker’s dummy', box: [943, 355, 81, 316], near: 'behind the dressmaker’s dummy', dud: 'It’s wearing a half-finished waistcoat and an air of mystery. Only the waistcoat is real.' },
      easel:    { kind: 'tool', tool: 'palette', label: 'Easel', box: [194, 292, 189, 386] },
      trunk:    { kind: 'puzzle', puzzle: 'cipher', label: 'Travelling trunk', box: [1076, 668, 352, 193], dud: 'The trunk is full of theatre costumes. You resist the pirate hat.' },
      count:    { kind: 'count', label: 'Hat boxes', box: [1436, 345, 124, 378], text: 'Striped hat boxes, stacked any old how.' },
    },
    conservatory: {
      bench:    { kind: 'state', label: 'Garden bench', box: [1087, 450, 500, 282] },
      fountain: { kind: 'hide', label: 'Lily fountain', box: [560, 490, 462, 250] },
      potting:  { kind: 'slot', label: 'Potting bench', box: [106, 462, 340, 208], near: 'among the flowerpots', dud: 'Compost, twine and a snail named Gerald, according to the label.' },
      door:     { kind: 'slot', label: 'Watering can', box: [990, 612, 135, 97], near: 'behind the watering can', dud: 'Half a can of rainwater and a leaf.' },
      count:    { kind: 'count', label: 'Orchids', box: [112, 300, 390, 114], text: 'Prize orchids. The card says “Do not sing to them”.' },
    },
    boathouse: {
      crate:    { kind: 'state', label: 'Lantern and tide post', box: [1068, 381, 145, 350] },
      engine:   { kind: 'hide', label: 'Motorboat engine box', box: [681, 568, 165, 99] },
      bench:    { kind: 'slot', label: 'Workbench', box: [1189, 478, 336, 191], near: 'under the workbench', dud: 'Varnish, sandpaper and a half-carved duck.' },
      rope:     { kind: 'slot', label: 'Coiled rope', box: [145, 695, 182, 126], near: 'under the coiled rope', dud: 'You lift the rope. A crab salutes and leaves.' },
      tackle:   { kind: 'tool', tool: 'magnet', label: 'Fishing tackle', box: [142, 250, 220, 386] },
      fuse:     { kind: 'puzzle', puzzle: 'wires', label: 'Fuse box', box: [1286, 236, 112, 152], dud: 'The fuse box is humming along nicely. Nothing hidden inside.' },
      count:    { kind: 'count', label: 'Lobster pots', box: [1158, 651, 441, 201], text: 'Lobster pots. Nobody home.' },
    },
  };

  /* Things that are only there to be poked at. They cost no time and prove nothing. lamp: which lamps the switch works. */
  const POKES = {
    hall: {
      door:     { label: 'Front door', box: [643, 238, 201, 411], text: 'Bolted, chained and bolted again. The storm has tried the handle twice and gone away in a sulk.' },
      post:     { label: 'The post', box: [649, 628, 150, 58], text: 'Two bills, a seed catalogue and a postcard from a man who is having a lovely time in Whitby.' },
      tablelamp: { label: 'Table lamp', box: [266, 446, 72, 84], lamp: 'buzz', on: 'It buzzes, thinks about it, and comes back on.', out: 'Click. The telephone table has gone very dark and rather sinister.' },
      tubes:    { label: 'Speaking tubes', box: [292, 24, 76, 345], text: 'You blow down the one marked “Kitchen”. After a moment the kitchen blows back.' },
      fern:     { label: 'Potted fern', box: [211, 511, 139, 189], text: 'It has lived in this hall for thirty years on cold tea and spite.' },
      boots:    { label: 'Wellingtons', box: [498, 585, 64, 78], text: 'There’s a newt in the left one. He was here first, so you apologise.' },
      barometer: { label: 'Barometer', box: [1184, 190, 70, 70], text: 'The needle points to “Stormy”. Underneath, in pencil, somebody has added “obviously”.' },
      statue:   { label: 'Bronze lamp', box: [1224, 301, 66, 188], text: 'She has been holding that lamp up since 1911 and would like a sit down.' },
      admiral:  { label: 'The Admiral', box: [114, 44, 184, 216], text: 'Admiral Gullwick. He crossed every ocean there is, and got lost twice on the way to the bathroom.' },
      bags:     { label: 'Luggage', box: [1406, 545, 193, 217], text: 'Somebody’s aunt left it here in 1922. Nobody has dared to open it, in case she’s still cross.' },
      bucket:   { label: 'Bucket', box: [1313, 685, 86, 75], text: 'Drip. You wait. Drip. You leave before it becomes a hobby.' },
    },
    gallery: {
      curtain2: { label: 'The other curtain', box: [582, 0, 141, 650], text: 'Velvet, dust and a cricket ball. It has been there since a very exciting summer.' },
      sun:      { label: 'Sunburst lamp', box: [709, 96, 221, 175], lamp: 'lamp', on: 'The sun comes up. It’s the only one you’ll see tonight.', out: 'Sunset. The whole room holds its breath.' },
      sea:      { label: 'Picture of the sea', box: [1011, 119, 165, 153], text: '“Calm Evening off Gullwick Point”. It must be a very old painting.' },
      metronome: { label: 'Metronome', box: [1171, 410, 58, 58], text: 'Tick. Tock. Tick. You put it back before you start marching.' },
      cello:    { label: 'Cello', box: [985, 372, 108, 270], text: 'You pluck the low string. Somewhere in the house a dog sits up and has a think.' },
      harp:     { label: 'Harp', box: [0, 331, 137, 415], text: 'Eleven strings are missing. The spiders have replaced nine of them, and done it rather well.' },
      bucket:   { label: 'Bucket', box: [929, 633, 63, 58], text: 'Rainwater, in B flat.' },
    },
    kitchen: {
      range:    { label: 'Kitchen range', box: [354, 475, 399, 194], text: 'It has been alight since the old King’s birthday. Nobody can remember which king.' },
      logs:     { label: 'Log basket', box: [120, 596, 118, 99], text: 'Logs, kindling and a croquet hoop. It was a long winter.' },
      broom:    { label: 'Broom', box: [350, 372, 58, 278], text: 'Worn down on one side only. Whoever sweeps in here always starts from the left.' },
      bread:    { label: 'Loaf of bread', box: [396, 556, 112, 66], text: 'You knock on it. It’s either done or somebody’s in.' },
      bells:    { label: 'Servants’ bells', box: [755, 110, 232, 123], lamp: 'buzz', on: 'The little red bulb is back, buzzing like a wasp in a jam jar.', out: 'You tap the red bulb and it goes out. The silence is delicious.' },
      pans:     { label: 'Pots and pans', box: [775, 249, 206, 102], text: 'You try not to touch them. You touch them. Everybody in the house now knows you’re in the kitchen.' },
      bucket:   { label: 'Mop and bucket', box: [1268, 634, 112, 88], text: 'Grey water and a very tired mop. You know exactly how it feels.' },
      mouse:    { label: 'Mouse hole', box: [877, 600, 58, 58], text: 'Two bright eyes and a crumb of cheese. The mouse would like to speak to a solicitor.' },
    },
    library: {
      owl:      { label: 'Stuffed owl', box: [1222, 278, 58, 67], text: 'It looks wise, but it’s full of sawdust. You’ve met people like that.' },
      steps:    { label: 'Little steps', box: [1357, 400, 132, 278], text: 'For reaching the third shelf. A second, smaller set would be handy for reaching these.' },
      mclock:   { label: 'Mantel clock', box: [721, 336, 87, 58], text: 'It stopped at twenty to four in 1926, and has been right twice a day ever since.' },
      bellows:  { label: 'Bellows', box: [590, 542, 58, 139], text: 'You give them a squeeze. The fire perks up and so do you.' },
      standlamp: { label: 'Standard lamp', box: [1311, 346, 94, 100], lamp: 'buzz', on: 'It hums, blinks twice and gets on with it.', out: 'Off. The armchair looks a good deal more suspicious now.' },
    },
    study: {
      lamp:     { label: 'Desk lamp', box: [835, 461, 85, 85], lamp: 'lamp', on: 'The desk comes back, and nothing on it has moved. Good.', out: 'Dark. You can hear the filing cabinet settling.' },
      sandwich: { label: 'Half a sandwich', box: [920, 512, 58, 58], text: 'Cheese and pickle, one bite taken. The rest was filed.' },
      moths:    { label: 'Case of moths', box: [163, 144, 173, 133], text: 'Every one is labelled in tiny handwriting. The last label just says “ate my scarf”.' },
      radio:    { label: 'Wireless', box: [1007, 399, 87, 96], text: '“…gales in all areas. Repeat, all areas. Please stop asking.”' },
      keylamp:  { label: 'Picture light', box: [1156, 142, 82, 58], lamp: 'buzz', on: 'A smart tap, and on it comes again.', out: 'It goes out with a small, offended ping.' },
      bin:      { label: 'Leather armchair', box: [305, 550, 118, 200], text: 'Down the side of the seat are nine drafts of a letter to the council about the gulls. They get shorter, and ruder.' },
    },
    attic: {
      star:     { label: 'Theatre star', box: [1043, 186, 212, 253], lamp: 'buzz', on: 'Fizz, flicker, and there it is. Still a star, whatever the bulbs think.', out: 'You pull the plug. Somewhere a ghost says “Well, really”.' },
      cage:     { label: 'Birdcage', box: [65, 494, 101, 119], text: 'Empty, with the door open and a tiny ladder outside. Good for him.' },
      masks:    { label: 'Theatre masks', box: [560, 141, 93, 121], text: 'One has just heard the joke. The other one was told it.' },
      horse:    { label: 'Rocking horse', box: [158, 550, 283, 241], text: 'He creaks forward, creaks back, and gives you a look that says he remembers a better class of rider.' },
      ghost:    { label: 'Something under a sheet', box: [1398, 404, 66, 250], text: 'You count to three and lift the sheet. It’s a chair. You both pretend that didn’t happen.' },
      lantern:  { label: 'Storm lantern', box: [289, 128, 58, 105], lamp: 'lamp', on: 'Lit again. The rafters look almost friendly.', out: 'You turn it down. Now there’s only the moon, and she isn’t saying anything.' },
    },
    conservatory: {
      heron:    { label: 'Bronze heron', box: [744, 352, 118, 136], text: 'He has been watching that pool for forty years. The fish have never once let on.' },
      gerald:   { label: 'Gerald', box: [432, 644, 58, 58], text: 'Gerald has moved eleven inches since Tuesday. He has an alibi for every one of them.' },
      gnome:    { label: 'Garden gnome', box: [262, 594, 72, 128], text: 'He’s been fishing down the drain all evening. You ask if they’re biting. He says nothing, which is professional.' },
      fern:     { label: 'Tree fern', box: [0, 501, 151, 275], text: 'It tickles. You are now wearing some of it.' },
      lanternl: { label: 'Hanging lantern', box: [257, 0, 79, 233], lamp: 'lamp', on: 'Warm light, and forty surprised moths.', out: 'The leaves close in a little. They were waiting for that.' },
      lanternr: { label: 'Faulty lantern', box: [1319, 0, 79, 213], lamp: 'buzz', on: 'You flick it with one finger. It comes on out of fright.', out: 'It was going to go out anyway. You’ve only saved it the trouble.' },
    },
    boathouse: {
      floats:   { label: 'Glass floats', box: [362, 132, 74, 173], text: 'You see yourself three times, upside down, looking no cleverer.' },
      anchor:   { label: 'Anchor', box: [41, 484, 175, 203], text: 'You try to lift it. The anchor wins, as anchors do.' },
      bulb:     { label: 'Bare bulb', box: [1262, 0, 71, 240], lamp: 'buzz', on: 'It crackles, and then it glows. You step back a bit.', out: 'Off. The fuse box hums a little louder to keep its spirits up.' },
      lantern:  { label: 'Hanging lantern', box: [212, 0, 77, 227], lamp: 'lamp', on: 'Better. The sea looks further away with the light on.', out: 'Now it’s only you, the tide and the lighthouse.' },
      gull:     { label: 'Gull', box: [1134, 320, 98, 71], text: 'It’s a real one. It has been sitting there all night, judging the knots.' },
    },
  };

  /* Where the guest in each room stands: x (feet centre), y (feet), height in px. */
  const STAND = {
    hall: [905, 862, 576], gallery: [530, 854, 588], kitchen: [880, 854, 576], library: [880, 854, 571],
    study: [1062, 854, 565], attic: [118, 866, 571], conservatory: [452, 854, 576], boathouse: [520, 856, 576],
  };

  const TOOLS = {
    poker:   { name: 'Fire poker',    a: 'the fire poker',    mark: 'prised', noise: 'loud',  size: 'big',   there: 'The poker is in its stand under a coat of cold ash. Nobody has touched it tonight.', gone: 'The tongs and the brush are here. The poker isn’t.' },
    palette: { name: 'Palette knife', a: 'the palette knife', mark: 'prised', noise: 'quiet', size: 'small', there: 'The palette knife is glued to the easel by a blob of dried paint. Nobody used it tonight.', gone: 'Brushes, paints, a turpentine jar. The palette knife is missing from its groove.' },
    icepick: { name: 'Ice pick',      a: 'the ice pick',      mark: 'picked', noise: 'loud',  size: 'big',   there: 'The long ice pick is frozen fast into the ice block. It’s been there all evening.', gone: 'There’s a neat, deep hole in the ice where the long ice pick ought to be.' },
    hatpin:  { name: 'Hatpin',        a: 'the hatpin',        mark: 'picked', noise: 'quiet', size: 'small', there: 'Lady Gullwick’s hatpin is still stuck through her best hat, with the veil wound round it.', gone: 'Lady Gullwick’s best hat, with two small holes and no hatpin.' },
    key:     { name: 'Skeleton key',  a: 'the skeleton key',  mark: 'clean',  noise: 'loud',  size: 'small', there: 'The old skeleton key is on its hook, tied down with the housekeeper’s ribbon. The knot hasn’t been touched. It only fits cases and cupboards, and it shrieks in every one of them.', gone: 'A row of keys and one bare hook, labelled “Skeleton, for cases and cupboards. Shrieks in the lock.”' },
    magnet:  { name: 'Fishing magnet', a: 'the fishing magnet', mark: 'clean', noise: 'quiet', size: 'big',  there: 'The salvage magnet and its pole are still padlocked to the wall.', gone: 'The padlock hangs open. The salvage magnet and its long pole have gone.' },
  };
  const MARKS = {
    prised: { title: 'A bent frame', text: 'The lock is untouched, but the brass frame of the case is bent outward. Somebody prised it open with something flat and strong.', short: 'The case was prised open' },
    picked: { title: 'A scratched lock', text: 'Fine bright scratches ring the keyhole. Somebody picked the lock with something long and sharp.', short: 'The lock was picked' },
    clean:  { title: 'Not a scratch', text: 'There isn’t a mark on the case. The lock simply opened, as if it had been asked nicely.', short: 'The case was opened without a mark' },
  };
  const FITS = { mark: { prised: ['poker', 'palette'], picked: ['icepick', 'hatpin'], clean: ['key', 'magnet'] } };

  const HIDES = {
    clock:    { room: 'hall',         name: 'Grandfather clock', a: 'the grandfather clock',   level: 'ground', touch: 'oily',  metal: false, look: 'It says half past nine. It has said half past nine since Easter.' },
    horn:     { room: 'gallery',      name: 'Gramophone',        a: 'the gramophone horn',     level: 'ground', touch: 'dusty', metal: true,  look: 'The brass horn is big enough to lose a cat in.' },
    kettle:   { room: 'kitchen',      name: 'Copper kettle',     a: 'the big copper kettle',   level: 'ground', touch: 'damp',  metal: true,  look: 'It holds four gallons and weighs about the same as you.' },
    atlas:    { room: 'library',      name: 'Giant atlas',       a: 'the hollow atlas',        level: 'up',     touch: 'dusty', metal: false, slim: true, look: 'It’s as thick as a doorstep. It sounds a little hollow.' },
    globe:    { room: 'study',        name: 'Standing globe',    a: 'the standing globe',      level: 'up',     touch: 'oily',  metal: false, look: 'It spins on a well-greased axle, and there’s a seam around the equator.' },
    bath:     { room: 'attic',        name: 'Tin bath',          a: 'the tin bath in the attic', level: 'up',   touch: 'damp',  metal: true,  look: 'Rain drips in from the roof. The water is too dark to see the bottom.' },
    fountain: { room: 'conservatory', name: 'Lily fountain',     a: 'the lily fountain',       level: 'out',    touch: 'damp',  metal: false, look: 'Lily pads cover the whole pool. Anything could be under them.' },
    engine:   { room: 'boathouse',    name: 'Boat engine box',   a: 'the motorboat’s engine box', level: 'out', touch: 'oily',  metal: true,  look: 'A steel box with a heavy lid. The catch is stiff with grease.' },
  };
  const LEVELS = {
    ground: { title: 'Tracks that stay put', text: 'Scuffs on the hall rug, made in the dark and in a hurry. They never go near the stairs or the front door. Whatever the thief was carrying stayed on the ground floor.', short: 'It’s hidden on the ground floor', next: 'Tomorrow, hide it on the ground floor.' },
    up:     { title: 'Tracks to the stairs', text: 'Scuffs on the hall rug, made in the dark and in a hurry. They run straight to the stairs and only the toes touched. The thief went up.', short: 'It’s hidden upstairs', next: 'Tomorrow, hide it upstairs.' },
    out:    { title: 'Tracks to the door', text: 'Scuffs on the hall rug, made in the dark and in a hurry, and rain blown in over them. The thief went out of the front door.', short: 'It’s hidden outside the main house', next: 'Tomorrow, take it out of the house.' },
  };
  const TOUCH = {
    dusty: { title: 'A dusty glove', text: 'One of the white gloves from the display case. The fingertips are furred with old, dry dust.', short: 'The hiding place is dry and dusty' },
    oily:  { title: 'An oily glove', text: 'One of the white gloves from the display case. The fingertips are black with machine oil.', short: 'The hiding place is oily' },
    damp:  { title: 'A damp glove', text: 'One of the white gloves from the display case. It’s soaked to the wrist.', short: 'The hiding place is wet' },
  };
  /* `lines` is what the torn or scrambled version of a note says, so the finished card has to say the same. */
  const METAL = {
    true:  { title: 'Orders: where to hide it', text: '“Tuck it inside, where I told you. Metal will clang, so mind your elbows. I will collect it while they are all finding their coats.” There’s no name, only a drawing of a magpie’s feather.', short: 'The hiding place is made of metal', next: 'Tomorrow, hide it in something metal.', lines: ['TUCK IT INSIDE', 'METAL WILL CLANG'] },
    false: { title: 'Orders: where to hide it', text: '“Tuck it inside, where I told you. It is not a metal thing, so it won’t ring if you knock it. I will collect it while they are all finding their coats.” There’s no name, only a drawing of a magpie’s feather.', short: 'The hiding place isn’t metal', next: 'Tomorrow, hide it in something that isn’t metal.', lines: ['TUCK IT INSIDE', 'NOT A METAL THING'] },
  };
  /* On the last night nobody is giving orders. The Magpie is making notes. */
  const METAL_LAST = {
    true:  { title: 'The Magpie’s own notes', text: '“Tonight I must do it myself. Tuck it inside, and remember that metal will clang.” In the corner there’s a drawing of a magpie’s feather.', short: 'The hiding place is made of metal' },
    false: { title: 'The Magpie’s own notes', text: '“Tonight I must do it myself. Tuck it inside. It is not a metal thing, so it won’t ring if I knock it.” In the corner there’s a drawing of a magpie’s feather.', short: 'The hiding place isn’t metal' },
  };
  const SIZE = {
    small: { title: 'Orders: what to use', text: '“Borrow the tool during supper. It fits in a pocket, and nobody will miss it till morning.” There’s no name, only a drawing of a magpie’s feather.', short: 'The tool fits in a pocket', next: 'Tomorrow, borrow something that fits in a pocket.', lines: ['BORROW THE TOOL', 'IT FITS IN A POCKET'] },
    big:   { title: 'Orders: what to use', text: '“Borrow the tool during supper. It is too long for a pocket, so hide it under your coat.” There’s no name, only a drawing of a magpie’s feather.', short: 'The tool is too long for a pocket', next: 'Tomorrow, borrow something too long for a pocket.', lines: ['BORROW THE TOOL', 'TOO LONG FOR A POCKET'] },
  };

  /* Why the thief did it. The Magpie either threatened them or promised them something, and it was about money, the past or the future. */
  const TONE = {
    threat:  { title: 'Orders: a threat', text: '“Do as I say, or you will be sorry. You know I can do it.” There’s no name, only a drawing of a magpie’s feather.', short: 'The thief was threatened', lines: ['DO AS I SAY', 'OR YOU WILL BE SORRY'] },
    promise: { title: 'Orders: a promise', text: '“Do this one thing, and I will help you to what you want most. I keep my promises.” There’s no name, only a drawing of a magpie’s feather.', short: 'The thief was promised something', lines: ['DO THIS ONE THING', 'AND I WILL HELP YOU'] },
  };
  const TOPIC = {
    money:  { title: 'A final demand', text: 'A bill, dropped {near} and stamped FINAL DEMAND in red. Somebody has cut the name out with nail scissors and pinned a magpie’s feather in the hole. The thief’s weak spot was money.', short: 'The thief’s weak spot was money', list: 'The thief’s weak spot was money', mind: 'worried about money' },
    past:   { title: 'A spoiled photograph', text: 'An old photograph, dropped {near}. One face has been cut out, and “I KNOW WHAT HAPPENED” is written on the back in capitals. A magpie’s feather is pinned to the corner. The thief’s weak spot was something in the past.', short: 'The thief’s weak spot was the past', list: 'The thief’s weak spot was something in the past', mind: 'worried about the past' },
    future: { title: 'A ringed date', text: 'A page from this year’s calendar, dropped {near}. One day this week has a ring round it, and “YOUR BIG CHANCE” beside it. A magpie’s feather is pinned through the middle. The thief’s weak spot was something they were hoping for.', short: 'The thief was hoping for something', list: 'The thief’s weak spot was something they were hoping for', mind: 'hoping for something big' },
  };
  const WHYS = {
    debt:      { name: 'A threat over debts', tone: 'threat',  topic: 'money',  a: 'because the Magpie threatened to call in {their} debts', did: 'The Magpie threatened to have every penny called in at once.' },
    blackmail: { name: 'A threat to tell a secret', tone: 'threat',  topic: 'past',   a: 'because the Magpie threatened to tell an old secret', did: 'The Magpie threatened to tell the newspapers.' },
    sabotage:  { name: 'A threat to a big chance', tone: 'threat', topic: 'future', a: 'because the Magpie threatened to spoil {their} big chance', did: 'The Magpie threatened to see that it never happened.' },
    bribe:     { name: 'A promise to pay debts',  tone: 'promise', topic: 'money',  a: 'because the Magpie promised to pay off {their} debts', did: 'The Magpie promised to pay the lot.' },
    justice:   { name: 'A promise to clear a name',  tone: 'promise', topic: 'past',   a: 'because the Magpie promised to clear {their} name', did: 'The Magpie promised to put a stop to the talk for good.' },
    dream:     { name: 'A promise of a big chance', tone: 'promise', topic: 'future', a: 'because the Magpie promised {them} {their} big chance', did: 'The Magpie promised to make sure of it.' },
  };
  /* The clockwork timer gives away one thing about the Magpie each night. */
  const TIMER = {
    text: 'Wired to the fuses there’s a clockwork timer, set to cut the lights at nine and bring them back five minutes later. A magpie’s feather is stuck to the lid. It only runs for three hours, so whoever wound it was in the house this evening.',
    first: 'Wired to the fuses there’s a clockwork timer, set to cut the lights at nine and bring them back five minutes later. A magpie’s feather is stuck to the lid. This one runs for two days. It was wound the day before the first theft, when all eight guests were here for Lady Gullwick’s lunch, so it could have been any of them.',
    more: ['The fuse box has a clockwork timer in it, like the night before. Lights out at nine, and back on five minutes later. There’s a magpie’s feather stuck to the lid. This one only runs for three hours, so whoever wound it was in the house this evening.', 'A clockwork timer is ticking away on the fuses, with a magpie’s feather stuck to the lid. It’s set for nine, and for five minutes. It only runs for three hours, so whoever wound it was in the house this evening.', 'You know what you’ll find, and there it is. A clockwork timer on the fuses, a magpie’s feather on the lid, and five dark minutes at nine. It only runs for three hours, so whoever wound it was in the house this evening.'],
    hair:   { text: v => `One ${v} hair is caught in the cogs.`, short: v => `The Magpie has ${v} hair` },
    height: { text: v => v === 'tall' ? 'It was up on a beam eight feet high, with the wires hanging down, and there’s no ladder. The Magpie is tall.' : 'There’s an upturned bucket underneath, with two scuff marks on it. The Magpie is short, and needed a step up.', short: v => `The Magpie is ${v}` },
    hand:   { text: v => `The brass is scratched where the key was turned. Those are the marks a ${v}-handed person leaves.`, short: v => `The Magpie is ${v}-handed` },
    scent:  { text: v => `It’s wrapped in a rag that smells strongly of ${v}.`, short: v => `The Magpie smells of ${v}` },
    place:  { text: v => v === 'staff' ? 'It’s tied up with the green cord that the staff wear their keys on. The Magpie works here.' : 'A clipped ferry ticket is folded under it to keep it level. The people who work here don’t need tickets. The Magpie came as a guest.', short: v => v === 'staff' ? 'The Magpie works in the house' : 'The Magpie came as a guest' },
  };
  /* The same thing, noticed by a thief who's willing to talk. */
  const SIGN = {
    hair: v => `I never saw a face. But there was one ${v} hair folded up inside the letter.`,
    height: v => v === 'tall' ? 'I saw a shadow on the wall, putting something in my coat pocket. It had to stoop.' : 'I saw a shadow on the wall, putting something in my coat pocket. It was up on its toes to reach.',
    hand: v => `I saw a hand come round the cloakroom door and slip something into my coat. It was the ${v} hand.`,
    scent: v => `I never saw a face. But the letter smelled of ${v}, and so did my pocket, for days.`,
    place: (v, staff) => v === 'staff' ? 'The cloakroom was locked when that letter got into my coat. Only the staff have the key.' : `The letter was written on the back of a ferry ticket. ${staff ? 'Those of us who work here' : 'The people who work here'} don’t need tickets.`,
  };
  const PLACE = { say: { staff: 'works in the house', guest: 'came as a guest' } };
  /* On the fourth night there's also a page of the sale catalogue under the timer: half of the reason behind it all. */
  const WEDGE = {
    sold: { text: 'Under the timer is a page of the catalogue for Saturday’s sale. Somebody has written a price beside every treasure, in Austrian money.', short: 'The Magpie meant to sell the treasures' },
    kept: { text: 'Under the timer is a page of the catalogue for Saturday’s sale. Somebody has scratched out the word SALE so hard that the paper has torn.', short: 'The Magpie never meant to sell the treasures' },
  };
  /* What the Magpie wanted all along. Two finds on the last night settle it. */
  const FATE = {
    sold: { title: 'The Magpie’s nest', text: 'There’s a loose brick beside the fuse box, scraped clean as if it was moved only tonight. Behind it is a hollow lined with black and white feathers: the Magpie’s nest. Inside are five packing labels, one for each night’s treasure, addressed to a dealer in Vienna. The top one has a price on it already.', short: 'The Magpie meant to sell the treasures' },
    kept: { title: 'The Magpie’s nest', text: 'There’s a loose brick beside the fuse box, scraped clean as if it was moved only tonight. Behind it is a hollow lined with black and white feathers: the Magpie’s nest. Inside is a sketchbook with a careful drawing of each treasure. Under every one is written “NOT FOR SALE”.', short: 'The Magpie never meant to sell the treasures' },
  };
  const GRUDGE = {
    angry: { title: 'A letter never sent', text: '“Dear Lady Gullwick, you never asked what your good luck cost other people. Soon you will know.” It was never posted.', short: 'The Magpie is angry with Lady Gullwick', said: 'She never asked what her good luck cost other people. Soon she will know.', lines: ['YOU NEVER ASKED', 'SOON YOU WILL KNOW'] },
    fond:  { title: 'A letter never sent', text: '“Dear Lady Gullwick, please forgive me. You were always kind, and none of this is your fault.” It was never posted.', short: 'The Magpie is fond of Lady Gullwick', said: 'Nothing at all. She was always kind to me. I only wish it could be anybody else’s house.', lines: ['PLEASE FORGIVE ME', 'YOU WERE ALWAYS KIND'] },
  };
  const GRAND = {
    profit:  { name: 'For the money', fate: 'sold', grudge: 'fond', a: 'for the money, and nothing personal',
      story: 'It was never personal. A dealer in Vienna was paying by the piece, and {name} was tired of being the poorest person in a rich house. {They} picked out guests with something to lose, and let them take the risks.',
      law: 'The constable takes {name} across on the last ferry. The dealer in Vienna waits at the station for a parcel, and gets six policemen instead. On Saturday Lady Gullwick sells her treasures after all, and buys the village a new lifeboat.',
      mercy: 'You speak up for {name}, who tells the police everything about the dealer in Vienna. Four more stolen collections turn up in his cellar. {Name} goes home on the last ferry, a good deal poorer and a good deal lighter.' },
    ruin:    { name: 'To ruin Lady Gullwick', fate: 'sold', grudge: 'angry', a: 'to ruin Lady Gullwick',
      story: 'The money hardly mattered. Years ago Lady Gullwick laughed at {name} in front of the whole county, and forgot about it by teatime. {Name} did not. {They} meant to sell every treasure in the house, and send Lady Gullwick the receipts.',
      law: '{Name} goes quietly, and takes the quarrel along. Lady Gullwick reads your whole report, shuts herself in the study, and comes out an hour later looking older. She never does remember what she said.',
      mercy: 'You put the two of them in the study and shut the door. There’s shouting. Then there’s nothing. Then there’s the sound of two people laughing until they cry. Lady Gullwick says she’s sorry, and means it.' },
    rescue:  { name: 'To stop the sale', fate: 'kept', grudge: 'fond', a: 'to stop the treasures being sold',
      story: 'On Saturday the collection was to be split up and sold to five different countries. {Name} couldn’t bear it. {They} meant to hide every piece until the sale was called off, and then put them all back where they belonged.',
      law: 'The constable takes {name} away. On Saturday the treasures are sold, one by one, to five different countries. Nobody from the village goes to watch.',
      mercy: 'You tell Lady Gullwick why {they} did it. She’s quiet for a long time. Then she cancels the sale and turns the music room into a museum. {Name} looks after the key.' },
    reclaim: { name: 'To take back what was stolen', fate: 'kept', grudge: 'angry', a: 'to take back what was stolen long ago',
      story: 'The treasures were never the Gullwicks’ to begin with. A hundred years ago the first Lord Gullwick took them from the wreck of a ship that belonged to {name}’s family, and wrote “found” beside them in the house books. {Name} found the page years ago, and had waited ever since for Lady Gullwick to own up.',
      law: '{Name} is taken away, and the treasures stay where they are. But you keep the page from the house books, folded up in your notebook. Being solved isn’t the same as being settled.',
      mercy: 'You lay the old house book in front of Lady Gullwick, open at the right page. She reads it twice. The sale is called off, and by Sunday the treasures have gone home with {name}, and the glass cases stand empty on purpose.' },
  };

  /* Marks the thief left on things taken from the music room. {near} = where it was dropped. */
  const TRAITS = {
    hair: { label: 'Hair', thing: 'the cushion from the display case', values: ['dark', 'red', 'silver'], say: { dark: 'dark hair', red: 'red hair', silver: 'silver hair' },
      title: { dark: 'A dark hair', red: 'A red hair', silver: 'A silver hair' },
      text: v => `The velvet cushion from the display case, dumped {near}. One ${v} hair is caught in the pile.`, list: v => `The thief has ${v} hair` },
    height: { label: 'Height', thing: 'the clapper from the burglar bell', values: ['tall', 'short'], say: { tall: 'tall', short: 'short' },
      title: { tall: 'A high reach', short: 'Something to stand on' },
      text: v => v === 'tall' ? 'The clapper from the music room’s burglar bell, found {near}. The bell hangs nine feet up, and nobody had moved a chair. The thief is tall.' : 'The clapper from the music room’s burglar bell, found {near}. It’s wrapped in a cushion cover with two shoe marks on it, so somebody had to stand on a cushioned stool to reach. The thief is short.', list: v => `The thief is ${v}` },
    hand: { label: 'Hand', thing: 'the cord from the display case', values: ['left', 'right'], say: { left: 'left-handed', right: 'right-handed' },
      title: { left: 'A left-handed knot', right: 'A right-handed knot' },
      text: v => `The cord from the display case, found {near}. It’s been tied off in a hurry, and the knot is wound the way a ${v}-handed person winds it.`, list: v => `The thief is ${v}-handed` },
    shoes: { label: 'Shoes', thing: 'the nameplate from the display case', values: ['hobnail', 'smooth', 'rubber'], say: { hobnail: 'hobnail boots', smooth: 'smooth-soled shoes', rubber: 'rubber-soled shoes' },
      title: { hobnail: 'A hobnail print', smooth: 'A smooth print', rubber: 'A criss-cross print' },
      text: v => `The nameplate from the display case, found {near}. Somebody trod on it: ${{ hobnail: 'rows of little dents from a hobnailed boot', smooth: 'one long, smooth smear with no tread at all', rubber: 'the crisp criss-cross of a rubber sole' }[v]}.`, list: v => `The thief wore ${{ hobnail: 'hobnail boots', smooth: 'smooth-soled shoes', rubber: 'rubber soles' }[v]}` },
    scent: { label: 'Scent', thing: 'the dust cloth from the display case', values: ['pipe smoke', 'lavender', 'peppermint'], say: { 'pipe smoke': 'smells of pipe smoke', lavender: 'smells of lavender', peppermint: 'smells of peppermint' },
      title: { 'pipe smoke': 'A smoky cloth', lavender: 'A lavender cloth', peppermint: 'A minty cloth' },
      text: v => `The dust cloth from the display case, stuffed {near}. It smells strongly of ${v}.`, list: v => `The thief smells of ${v}` },
  };

  /* hello / later / last = how they greet Tess on nights 1-2, 3-4 and 5. caught = what they say when a lie comes out, firm = the same question to
     somebody who wasn't lying, slip = the Magpie's version on the last night. confess and own = when they're named as the thief; mask = as the Magpie.
     after = what became of them, if Tess let them talk. */
  const SUSPECTS = {
    brine: { name: 'Captain Brine', short: 'the Captain', role: 'Retired lighthouse keeper', they: 'he', hair: 'silver', height: 'tall', color: '#2f4a6d', place: 'guest', shoes: ['hobnail', 'rubber'],
      press: 'The Captain looks at you for a long moment. The rain fills in for him.', again: 'He says it again, slower, as if to a new deckhand.',
      hello: 'Evening, Miss Arkwright. The sea’s in a temper tonight, and so am I.',
      alone: 'At nine? I was {in}, {doing}. On my own, and that’s how I like it.',
      pair: 'At nine I was {in} with {other}. Neither of us budged, lights or no lights.',
      loud: 'I heard a great clunk from the music room, right in the dark. Like an anchor going down.',
      quiet: 'Not a sound from the music room. I can hear a bell buoy at two miles, so I’d have heard. Quiet work, that was.',
      up: 'Footsteps on the stairs, just after nine. Going up, two at a time.', ground: 'While the lights were out, somebody was hurrying about on the ground floor. Nobody touched the stairs, or opened a door to the weather, till they came back on.', out: 'I felt the draught when the front door went. Somebody ran out into that storm.',
      gossip: 'I’ll not point a finger. But {x} asked me twice what {t} might be worth.',
      doing: { hall: 'watching the barometer drop', kitchen: 'warming my bones by the range', library: 'reading the old tide tables', study: 'looking over the sea charts', attic: 'looking out for ships’ lights', conservatory: 'listening to the rain on the glass', boathouse: 'checking the moorings' },
      worry: { money: 'Money, if you must know. I owe more on my lighthouse than I’ll ever earn.', past: 'Old ghosts. The Patience went down on the rocks thirty years ago, and folk still ask whether my lamp was lit.', future: 'The lifeboat needs a new coxswain. I’ve put my name in, at my age. They decide this week.' },
      thing: { money: 'the money he owes on his lighthouse', past: 'whether his lamp was lit the night the Patience sank', future: 'his place on the lifeboat crew' },
      secret: 'All right. I was {true}, learning to knit. There’s a grandchild on the way. Not a word to the others.', item: 'half a tiny blue bootee, still on the needles, tagged “A. Brine”',
      caught: 'Then I was mistaken. A man can lose his bearings in the dark. Write down what you like.', confess: 'Fair enough, lass. You’ve a brighter lamp than mine ever was.', mask: 'Aye. I kept a light for forty years, lass. You learn a lot about people, watching them in the dark.',
      later: 'You again, lass. Good. Every night there’s a face gone from that table, and I don’t care for it.', last: 'Four of us left, lass. I’ve known lifeboats with better odds.',
      firm: 'I told you where I was, lass. I’ve nothing to add and nothing to take away.', slip: 'I’d lost my bearings, that’s all. And I was never near that timer. …You hadn’t mentioned a timer, had you?',
      own: { money: 'That lamp was my whole life, and the bank wanted it back, brick by brick. I’d have sold my own beard.', past: 'Thirty years I’ve told folk my lamp was lit that night. Say a thing that long and you start to doubt it. I never slept for thinking of it.', future: 'One more season in the lifeboat. That’s all I wanted. One more time being useful.' },
      after: { money: 'keeps his lighthouse. Lady Gullwick buys the debt, and charges him one kipper a year.', past: 'finds the old logbook in his morning post. The lamp was lit. It says so, in ink.', future: 'is made coxswain of the lifeboat, beard and all.' } },
    odette: { name: 'Odette Fairweather', short: 'Miss Fairweather', role: 'Opera singer', they: 'she', hair: 'red', height: 'short', color: '#1f6b57', place: 'guest', shoes: ['smooth', 'rubber'],
      press: 'Her hand stops halfway through a gesture, and stays there.', again: 'She says it again, with rather more feeling.',
      hello: 'Darling! At last, somebody with sense. I am simply in pieces about all this.',
      alone: 'At nine I was {in}, darling, {doing}. Quite alone. One must suffer for one’s art.',
      pair: 'I was {in} with {other}, darling, the whole time. I talked. {oHe} listened. It was perfect.',
      loud: 'There was a noise from the music room, a dreadful bang! I nearly swooned, and I never swoon for free.',
      quiet: 'The music room? Silent as a bad review. If someone was in there, they made no noise at all.',
      up: 'I heard someone dash up the stairs in the dark. No grace whatsoever.', ground: 'While it was dark, someone was scuttling about on the ground floor. They didn’t take the stairs, and they didn’t go out.', out: 'The front door banged and the cold came in. Someone went outside, in evening dress, I shouldn’t wonder.',
      gossip: 'I adore {x}, naturally. But I did see {ohim} admiring {t} rather hungrily at supper.',
      doing: { hall: 'waiting for my agent to telephone', kitchen: 'gargling with salt water', library: 'learning my lines', study: 'writing to my admirers', attic: 'trying on the old theatre costumes', conservatory: 'doing my breathing exercises', boathouse: 'practising my high notes where nobody would complain' },
      worry: { money: 'My dressmaker, my landlord, my florist. Darling, I owe simply everybody.', past: 'An old rumour. They say somebody else sang my most famous song, from behind the curtain. One never quite lives it down.', future: 'The Royal Opera, darling. They choose their leading lady this very week.' },
      thing: { money: 'her mountain of unpaid bills', past: 'who really sang her most famous song', future: 'her chance to star at the Royal Opera' },
      secret: 'Oh, very well. I was {true}, eating an entire trifle with my hands. If the papers hear of it, I’m finished.', item: 'an empty trifle bowl and one long green glove, very sticky',
      caught: 'How dare you. I was… overcome. An artist can’t be expected to remember rooms.', confess: 'Bravo, darling. A magnificent performance. I do so hate being upstaged.', mask: 'My finest role, darling, and nobody was ever supposed to clap. However did you see through it?',
      later: 'Darling, this house is turning into a very short play. Every night, another exit.', last: 'Four of us, darling. A quartet. And one of us is singing the wrong part.',
      firm: 'I said where I was, darling, and I never repeat a performance. Ask anybody.', slip: 'I was overcome, darling! Besides, I’d never write on such cheap paper. …Not that I’ve seen the letters, of course.',
      own: { money: 'I can live without applause, darling, but not without a roof. They were coming for the piano on Monday.', past: 'If it came out who really sang that song, I’d be a joke in three languages.', future: 'Twenty years in the chorus, darling, and one chance to stand at the front. I’d have stolen the moon.' },
      after: { money: 'pays her florist, her dressmaker and her landlord, in that order, after one sold-out concert on the pier.', past: 'stops her next concert halfway through, leads the real singer out from behind the curtain, and gets the longest ovation of her life.', future: 'opens at the Royal Opera. She sends you two tickets and a large photograph of herself.' } },
    quill: { name: 'Professor Quill', short: 'the Professor', role: 'Collector of moths', they: 'he', hair: 'dark', height: 'tall', color: '#b0812b', place: 'guest', shoes: ['smooth', 'rubber'],
      press: 'The Professor takes a breath, lets it go, and takes another.', again: 'He repeats it word for word. He seems pleased to be asked.',
      hello: 'Ah! Miss Arkwright. Mind the moth. It’s on your shoulder. No, don’t move.',
      alone: 'Nine o’clock… I was {in}, {doing}. On my own, I think. Yes. I’m nearly sure.',
      pair: 'I was {in} with {other}. I explained the feeding habits of the hawk moth. {oHe} was speechless.',
      loud: 'There was a loud report from the music room. It made me blot my notes.',
      quiet: 'I noted total silence from the music room at nine. I was listening for moths, you see.',
      up: 'Footsteps on the stairs, just after nine. I recorded them as “large mammal, ascending”.', ground: 'While it was dark, someone crossed the ground floor quickly. They didn’t climb the stairs, and they didn’t leave the house.', out: 'The front door opened, and the draught upset all my moths. Somebody had gone out into the storm.',
      gossip: 'I shouldn’t speculate. But {x} had a great many questions about {t}, and wrote down the answers.',
      doing: { hall: 'examining a moth on the coat stand', kitchen: 'mixing sugar water for the moths', library: 'looking up a wing pattern', study: 'labelling specimens', attic: 'counting the moths in the rafters', conservatory: 'setting a moth trap among the orchids', boathouse: 'looking for a rare marsh moth' },
      worry: { money: 'The museum has stopped my funds. I’ve been running the moth house on credit, and the credit has run out.', past: 'A moth was named after me. The Quill Hawk Moth. There are people who say I wasn’t the one who found it.', future: 'I’ve applied to lead the Amazon expedition. They tell us this week. I’ve packed already, which may have been hasty.' },
      thing: { money: 'the money he owes for his moth house', past: 'who really discovered the Quill Hawk Moth', future: 'his place on the Amazon expedition' },
      secret: 'Oh dear. I was {true}, crying over a novel. It was the one with the horse. Please don’t tell my colleagues.', item: 'a soggy novel about a brave horse, with “R. Quill” inside the cover',
      caught: 'That is… inconsistent with my notes. My notes must be wrong. They never are, though, are they?', confess: 'Yes. Your method was sound and your conclusion is correct. I’d give it full marks.', mask: 'I have always studied things that fly by night. In the end I became one. Full marks, Miss Arkwright.',
      later: 'Ah, Miss Arkwright. I’ve begun labelling the guests. It helps, when they keep disappearing.', last: 'Four specimens remain, Miss Arkwright. I’m one of them, which I find I don’t enjoy.',
      firm: 'I’ve checked my notes again. I was where I said I was. I even drew a small map.', slip: 'A slip in my notes, that’s all. One can’t wind a clock and keep a diary at the same… Did I say wind a clock?',
      own: { money: 'Four thousand moths depend on me, Miss Arkwright. They eat before I do. I couldn’t let their lamps go out.', past: 'It was my assistant who found that moth. I was going to say so. I’ve been going to say so for eleven years.', future: 'I’ve dreamed of the Amazon since I was six. I told myself it was only a trinket in a glass case.' },
      after: { money: 'keeps his moth house open by charging children a penny to hold a hawk moth. There’s a queue.', past: 'writes to the museum about who really found the moth. It carries his assistant’s name now. He says it suits her.', future: 'sails for the Amazon with eleven nets and no warm socks.' } },
    pottle: { name: 'Mrs Pottle', short: 'Mrs Pottle', role: 'The cook', they: 'she', hair: 'silver', height: 'short', color: '#5b7fa3', place: 'staff', shoes: ['hobnail', 'smooth'],
      press: 'Mrs Pottle’s hands stay on her hips. The smile stays too, but it has stopped moving.', again: 'She tells you again, in the voice she keeps for recipes.',
      hello: 'You’ve not eaten, have you? I can tell. Sit down before you fall down, Miss Tess.',
      alone: 'Nine o’clock I was {in}, {doing}. All by myself, and it was the first peace I’d had all day.',
      pair: 'I was {in} with {other}, love. We had a good old natter in the dark.',
      loud: 'I heard a right old clatter from the music room. I said to myself, that’s not one of my pans.',
      quiet: 'Quiet as a mouse in the music room. And I know what a mouse sounds like, I’ve chased enough.',
      up: 'Somebody went thumping up those stairs. I’d only just polished them, too.', ground: 'While it was dark, someone was scurrying about on the ground floor. They never went up, and they never went out.', out: 'The front door blew open and somebody went out. Let all my warm air out with them.',
      gossip: 'I don’t tell tales. But {x} went three times round {t} before the soup was even served.',
      doing: { hall: 'mopping up after the umbrellas', kitchen: 'seeing to the bread dough', library: 'hunting for my recipe book', study: 'doing the grocer’s accounts', attic: 'fetching the spare blankets', conservatory: 'picking mint for the sauce', boathouse: 'seeing if we’d caught a lobster' },
      worry: { money: 'My sister’s bakery, love. I signed for the loan, and now the bank’s turned nasty.', past: 'My plum cake. It won the County Cup in 1911, and there are one or two who say it was never my recipe.', future: 'There’s a little tea shop by the sea. The lease comes up this week, and oh, I do want it.' },
      thing: { money: 'the loan on her sister’s bakery', past: 'whose recipe really won the County Cup', future: 'the lease on a little tea shop by the sea' },
      secret: 'You’ve caught me, love. I was {true}, learning a tap dance. I’m entering the pier show in the spring.', item: 'a dance chart, “Tap in Ten Lessons”, dusted with flour and signed “M. Pottle”',
      caught: 'I must have muddled it. It’s been a long day. Have a biscuit. Please have a biscuit.', confess: 'Oh, you clever thing. I’m ever so sorry. There’s a pie in the oven, mind it doesn’t burn.', mask: 'Nobody looks at the cook, love. Thirty years of carrying trays, and you hear every secret in the house.',
      later: 'Another one gone, love? I’ve stopped laying the table by name. I just put out forks and hope.', last: 'Only four for supper, and I made enough for ten. Eat something, love. You’ll need it.',
      firm: 'I was where I said I was, love. You can ask me till the custard sets, it’ll be the same answer.', slip: 'I must have muddled it, love. And don’t you go lifting that loose brick, you’ll trap your… What brick? I never said brick.',
      own: { money: 'I signed that paper so my sister could have her ovens. If they took the bakery, they’d take it from the both of us.', past: 'It was my gran’s recipe, love, and I let them put my name on the cup. I’ve not enjoyed a plum since.', future: 'Six tables and a bell on the door. I’ve had the curtains picked out for nine years.' },
      after: { money: 'saves the bakery with a cake stall on the pier. The bank manager is a regular.', past: 'enters the County Cup again, under her gran’s name, and wins it again.', future: 'gets her tea shop: six tables, a bell on the door, and a slice on the house for you.' } },
    crane: { name: 'Dash Crane', short: 'Mr Crane', role: 'Racing pilot', they: 'he', hair: 'dark', height: 'short', color: '#8a4a2c', place: 'guest', shoes: ['hobnail', 'smooth'],
      press: 'He opens his mouth, shuts it, and has a look at the ceiling.', again: 'He tells it again, with more hand movements.',
      hello: 'Hullo, Tess! Rotten luck, a theft and a storm. Can’t even fly you out of it.',
      alone: 'Nine? I was {in}, {doing}. Flying solo, I’m afraid.',
      pair: 'I was {in} with {other}. Told {ohim} about the Dover crash. Both of the Dover crashes.',
      loud: 'There was a bang from the music room. Sounded like a landing I’d rather forget.',
      quiet: 'Dead quiet from the music room. Whoever did it glided in with the engine off.',
      up: 'Somebody took the stairs at full throttle. Going up.', ground: 'While the lights were out, someone was taxiing about on the ground floor. No climb, and no exit either.', out: 'Somebody took off through the front door. In that crosswind!',
      gossip: 'Not cricket to tell, but {x} joked about how easy it would be to pinch {t}. At least, I think it was a joke.',
      doing: { hall: 'waiting for the weather report', kitchen: 'making myself a sandwich', library: 'reading up on engines', study: 'going over my flight maps', attic: 'judging the wind from the skylight', conservatory: 'having a quiet think', boathouse: 'admiring the motorboat' },
      worry: { money: 'I owe rather a lot on the aeroplane. The bank has started sending people round. Large people.', past: 'The Dover race. I won it, the other chap crashed, and people keep asking whether I saw his flare.', future: 'The Atlantic, Tess! They’re picking a pilot for the crossing this week, and I’m down to the last two.' },
      thing: { money: 'the money he owes on his aeroplane', past: 'what he saw the day he won the Dover race', future: 'his chance to fly the Atlantic' },
      secret: 'Hang it all. I was {true}, being airsick. Without leaving the ground. It was the noise of the wind. Don’t you dare laugh.', item: 'a paper bag, a tin of ginger biscuits and a note: “D. Crane, for emergencies”',
      caught: 'Navigation error. Happens to the best of us. Happens to me a great deal.', confess: 'Shot down in flames! Well flown, Tess. Honestly, well flown.', mask: 'I always did like a stunt. I didn’t think anyone was watching the sky. Well spotted, Tess.',
      later: 'Still here, Tess? So am I. I’ve taken to sitting with my back to the wall.', last: 'Last lap, Tess. Four in the air, and one of us is flying a false flag.',
      firm: 'Sorry, old thing, but that’s my story, and it happens to be true. I’d swear it on my propeller.', slip: 'Navigation error, that’s all. Anyway, a timer like that only runs for three hours, so I couldn’t… Look, forget I spoke.',
      own: { money: 'They were going to take the old girl away on a lorry. An aeroplane, Tess. On a lorry. I couldn’t stand it.', past: 'I did see his flare. I thought somebody else would stop. I’ve been flying away from it ever since.', future: 'Down to the last two, Tess. You don’t know what you’d do until you’re down to the last two.' },
      after: { money: 'keeps his aeroplane, and pays for it by giving the whole village rides, at a shilling a loop.', past: 'goes to Dover to see the other pilot. They talk all night. They’re building an aeroplane together now.', future: 'flies the Atlantic. He lands in the wrong country, but everybody is very nice about it.' } },
    sable: { name: 'Madame Sable', short: 'Madame Sable', role: 'Antiques dealer', they: 'she', hair: 'dark', height: 'tall', color: '#6e3560', place: 'guest', shoes: ['smooth', 'rubber'],
      press: 'Madame Sable says nothing. One eyebrow goes up, very slowly.', again: 'She repeats it exactly. She doesn’t waste new words on old questions.',
      hello: 'The girl detective. How charming. You have a cobweb on your hat.',
      alone: 'I was {in}, {doing}. Alone. I prefer the company of furniture.',
      pair: 'I was {in} with {other}. I would not call it a conversation, but I was certainly there.',
      loud: 'A crude, heavy noise came from the music room. No respect for antiques.',
      quiet: 'There was no sound from the music room. A professional touch. I was almost impressed.',
      up: 'Someone ran up the stairs. The third step creaks. It is Georgian.', ground: 'Someone hurried across the ground floor in the dark. Until the lights returned, nobody used the staircase or the front door.', out: 'The front door opened and shut. Someone preferred the storm to our company. I sympathised.',
      gossip: 'One hears things. {x} described {t} to me last week, in great detail, and asked what it would fetch.',
      doing: { hall: 'working out the age of the staircase', kitchen: 'admiring the old copper pans', library: 'looking for first editions', study: 'examining the writing desk', attic: 'looking for anything worth buying', conservatory: 'avoiding the conversation', boathouse: 'examining an old figurehead' },
      worry: { money: 'I borrowed a great deal to buy my shop. The lender has become impatient. I do not enjoy it.', past: 'I once sold a vase to a king. Somebody has begun to ask how old it really was.', future: 'The National Museum needs a new Keeper of Treasures. They choose this week. I expect to be chosen.' },
      thing: { money: 'the money she borrowed to buy her shop', past: 'the true age of a vase she once sold to a king', future: 'her hopes of a post at the National Museum' },
      secret: 'If you must know, I was {true}, talking to a teddy bear. He is called Augustus. He is a good listener.', item: 'an elderly teddy bear in a velvet cape, labelled “Property of M. Sable”',
      caught: 'You are mistaken, or I am. Let us say it is you.', confess: 'How tiresome. You have an excellent eye, child. Should you ever want a job, do not call me.', mask: 'A magpie only takes what others are careless with. You were not careless. I congratulate you.',
      later: 'You are still here. So am I. I begin to think we are the only two who can count.', last: 'Four left. I have attended auctions with less tension.',
      firm: 'I have told you where I was. I do not haggle.', slip: 'You are mistaken. And the feathers are a magpie’s, not a jackdaw’s, as anybody who had plucked… As I have been told.',
      own: { money: 'The man I borrowed from does not write letters. He sends his brothers. There are four of them.', past: 'The vase was eleven years old. The king was delighted with it. I wished him to stay delighted.', future: 'Thirty years of selling beautiful things to people who never look at them. For once, I wanted to be the one who keeps them.' },
      after: { money: 'pays back every penny, in person. The four brothers now cross the road when they see her.', past: 'writes to the king about the vase. He writes back that he always knew, and that he likes it.', future: 'becomes Keeper of Treasures at the National Museum. Nothing has gone missing since.' } },
    rory: { name: 'Rory Fennick', short: 'Rory', role: 'The gardener', they: 'he', hair: 'red', height: 'short', color: '#5c7a3c', place: 'staff', shoes: ['hobnail', 'rubber'],
      press: 'Rory looks down at his boots, and then straight back up at you.', again: 'He tells you again, just the same, and nods when he gets to the end.',
      hello: 'Miss Tess! I haven’t touched a thing, I swear. Well, a few things. I’m the gardener.',
      alone: 'Me? I was {in}, {doing}. By myself, so I suppose that’s no good to you.',
      pair: 'I was {in} with {other}, miss. Ask {ohim}. We were playing I-spy, but it was dark.',
      loud: 'There was a whopping great clang from the music room. I dropped my turnip.',
      quiet: 'I never heard a thing from the music room, and I’ve got good ears. Whoever it was, they were ever so quiet.',
      up: 'Someone went up the stairs quick as a squirrel, right after nine.', ground: 'While it was dark, someone was running about on the ground floor. They never went upstairs, and the front door stayed shut.', out: 'I heard the front door go. Somebody went out in all that rain.',
      gossip: 'I don’t want to get anyone in trouble. But {x} was asking me which night the dog sleeps soundest.',
      doing: { hall: 'wiping my boots, like I’m always told to', kitchen: 'scrubbing the carrots', library: 'looking up what’s eating the roses', study: 'filling in the seed order', attic: 'fetching the bulbs down from the dry shelf', conservatory: 'covering the orchids against the cold', boathouse: 'bailing out the rowing boat' },
      worry: { money: 'I’m behind with the rent on my cottage, miss. A long way behind.', past: 'They say the old head gardener left because of something I did. I was only twelve. I never told anyone what I saw.', future: 'There’s a place going at the Royal Gardens, miss. A proper apprenticeship. I hear this week.' },
      thing: { money: 'the rent he owes on his cottage', past: 'why the old head gardener really left', future: 'his apprenticeship at the Royal Gardens' },
      secret: 'Please don’t tell. I was {true}, writing a poem. It’s about a marrow. It’s quite long.', item: 'eleven verses titled “Ode to a Marrow”, by R. Fennick',
      caught: 'I… I got mixed up. All the rooms look the same in the dark. Don’t they?', confess: 'I’m sorry, Miss Tess. I’m glad it was you that found out. I’ve felt sick all night.', mask: 'Everybody talks in front of the gardener, miss. I just wrote it all down. I never meant it to go this far.',
      later: 'Miss Tess, I’ve been keeping a list of who’s gone. I don’t like having a list.', last: 'It’s one of us four, isn’t it, miss? I keep looking at everybody’s hands.',
      firm: 'But that’s where I was, miss. Honest. I’d not lie to you, I go all red.', slip: 'I got mixed up, miss. I’ve only been down to that fuse box the four times. …To dust it, I mean.',
      own: { money: 'I’ve been sleeping in the potting shed since March, miss. I didn’t like to say.', past: 'It was me that left the gate open, miss, the night the deer ate the roses. Mr Harker took the blame for me.', future: 'Nobody in my family’s ever been asked for by name, miss. The Royal Gardens asked for me by name.' },
      after: { money: 'is given the gate lodge, rent free, with a proper stove in it.', past: 'finds old Mr Harker, and tells him he’s sorry. They’re growing roses together now.', future: 'starts at the Royal Gardens. His first marrow wins a ribbon.' } },
    thrupp: { name: 'Mr Thrupp', short: 'Mr Thrupp', role: 'The butler', they: 'he', hair: 'silver', height: 'tall', color: '#4b4458', place: 'staff', shoes: ['smooth', 'rubber'],
      press: 'Mr Thrupp straightens a cuff that was already straight.', again: 'He repeats it, in the same order and at the same speed.',
      hello: 'Good evening, miss. I regret to announce that there has been a crime.',
      alone: 'At nine o’clock I was {in}, miss, {doing}. Unaccompanied. One finds a moment where one can.',
      pair: 'I was {in} with {other}, miss, throughout the interruption to the lighting.',
      loud: 'I regret to say there was a loud noise from the music room, miss. Most irregular.',
      quiet: 'The music room was entirely silent, miss. I would have noticed. It is my profession to notice.',
      up: 'A person ascended the stairs shortly after nine, miss. At a run. One does not run on the stairs.', ground: 'Someone passed along the ground floor while it was dark, miss. The stairs and the outer doors were not used.', out: 'The front door was opened from within, miss, and not by me. Someone went out.',
      gossip: 'It is not my place, miss. However, {x} did enquire what time I lock up {t}.',
      doing: { hall: 'winding the clocks', kitchen: 'counting the spoons', library: 'straightening the books', study: 'sorting the evening post', attic: 'airing the winter curtains', conservatory: 'closing the vents against the storm', boathouse: 'trimming the lamps for the ferry' },
      worry: { money: 'I have had losses, miss, at the pigeon races. I would rather not name the sum.', past: 'There was a silver spoon, miss, in another house, in 1894. It was never found. One was never quite cleared.', future: 'The Palace needs an under-butler, miss. My interview is this week. I have pressed the trousers twice.' },
      thing: { money: 'his losses at the pigeon races', past: 'the silver spoon that vanished in 1894', future: 'his interview at the Palace' },
      secret: 'I must confess, miss. I was {true}, sliding down a banister I had built myself. It is a private passion.', item: 'a small home-made banister and a tin of wax, monogrammed “T”',
      caught: 'I fear I misspoke, miss. In forty years I have never misspoken. How very unfortunate.', confess: 'Very good, miss. If I may say so, the butler is so seldom suspected these days.', mask: 'One hears everything, miss, and is asked about nothing. I had rather hoped that would continue.',
      later: 'Good evening again, miss. I have taken to counting the guests as well as the spoons.', last: 'Supper was for four, miss. I regret to say that one of the four is not to be trusted.',
      firm: 'I can only repeat myself, miss. I was where I said. I would put it in writing.', slip: 'I misspoke, miss. And I should never fold a letter in three, so it cannot have been… I believe I have said too much.',
      own: { money: 'It began with one pigeon, miss. A very plausible pigeon.', past: 'I have polished every spoon in this house twice a week, miss, so that nobody would ever have cause to count them.', future: 'One would like, just once, miss, to be announced, instead of doing the announcing.' },
      after: { money: 'gives up racing, and keeps one very plausible pigeon as a pet.', past: 'has a letter from the other house. The spoon was behind the dresser all along.', future: 'goes to the Palace, stays one week, and comes home. The tea was weak, he says.' } },
  };

  const TREASURES = {
    gull:     { name: 'the Moonstone Gull', blurb: 'a seabird carved from a single moonstone', found: 'It’s warm in your hand, as if it had been sitting in the sun. Lady Gullwick says it always is.' },
    astrolabe:{ name: 'the Admiral’s Astrolabe', big: true, blurb: 'a brass star-finder that has crossed every ocean', found: 'Its brass arm swings round and points straight at Lady Gullwick. She says it’s only a loose screw.' },
    bird:     { name: 'the Clockwork Nightingale', blurb: 'a silver bird that sings one song, once a year', found: 'When Lady Gullwick lifts it out, it spreads its silver wings and sings its one song. Nobody moves until it’s over.' },
    lantern:  { name: 'Saint Elmo’s Lantern', big: true, blurb: 'a ship’s lamp said to burn blue before a wreck', found: 'It’s burning when you lift it out, very small and very blue. Nobody lit it. Nobody mentions it.' },
    tiara:    { name: 'the Drowned Tiara', blurb: 'pearls, sapphires and a very bad reputation', found: 'Lady Gullwick tries it on, just for a moment, and the lamps all flicker. She puts it back rather quickly.' },
    egg:      { name: 'the Winter Egg', blurb: 'enamel and frost-white diamonds, with a secret inside', found: 'A knock has sprung its secret catch. Inside is a tiny gold hen, and under the hen is a note: “Kindly close the door.”' },
  };

  /* What Lady Gullwick says when each case is closed. */
  const LADY = [
    '“Under my own roof,” says Lady Gullwick, and sits down rather suddenly. “I baked that one a birthday cake.”',
    '“That’s two,” says Lady Gullwick. “I’ve begun to wonder what I’ve done to deserve it, Miss Arkwright. One doesn’t like to ask.”',
    '“I keep thinking about those feathers,” says Lady Gullwick. “Somebody wishes me good night every evening, as if nothing had happened.”',
    '“So it’s one of the four,” says Lady Gullwick. “I know them all by their footsteps, and I still couldn’t tell you which.”',
  ];

  const GADGETS = {
    glass:   { name: 'Magnifying glass', text: 'Every room shows how many clues are left to find in it.' },
    cocoa:   { name: 'Flask of cocoa', text: 'Start each night with 30 extra minutes.' },
    shoes:   { name: 'Quiet shoes', text: 'Moving between rooms takes 2 minutes instead of 5.' },
    picks:   { name: 'Set of lock picks', text: 'Once a night, open any puzzle lock without solving it.' },
    biscuit: { name: 'Biscuit the terrier', text: 'Once a night, Biscuit leads you to a room with a clue you’ve missed.' },
    candle:  { name: 'Spare candle', text: 'One more wrong accusation before the run ends.', once: true },
    torch:   { name: 'Pocket torch', text: 'Searching a hiding place takes 8 minutes instead of 20.', unlock: 2 },
    charm:   { name: 'Winning smile', text: 'Asking a question takes 2 minutes instead of 4.', unlock: 4 },
    handbook:{ name: 'The Lie-Spotter’s Guide', text: 'Once a night, find out whether one guest’s alibi is true.', unlock: 7 },
  };

  const TWISTS = {
    blackout: { name: 'Lights out', text: 'The fuses have blown again, and there are no more spares until the morning. Whatever you do to the fuse box, you’ll have to search by torchlight.' },
    planted:  { name: 'A planted clue', text: 'Something is off tonight. One of the four marks the thief left behind is a fake, meant to point at somebody else.' },
    ferry:    { name: 'An early ferry', text: 'The storm is clearing, and the last boat won’t wait for its proper time. It’s going half an hour early.' },
    locked:   { name: 'A locked room', text: 'Somebody locked one of the rooms after nine and hid the key. Find it.' },
    restless: { name: 'Restless guests', text: 'Nobody can sit still. The guests change rooms every half hour.' },
  };

  const COUNTS = {
    hall: { what: 'lit candles in the hall', min: 3, max: 8 }, kitchen: { what: 'pickle jars in the kitchen', min: 4, max: 9 },
    library: { what: 'gulls in the library painting', min: 3, max: 8 }, study: { what: 'ledgers stacked in the study', min: 3, max: 8 },
    attic: { what: 'hat boxes in the attic', min: 3, max: 7 }, conservatory: { what: 'orchids in the glasshouse', min: 3, max: 7 },
    boathouse: { what: 'lobster pots in the boathouse', min: 2, max: 6 },
  };

  /* The same thing, put another way. When something comes up a second or third time in a week (see `turn` in js/case.js) one of these is said instead.
     The facts have to be the same as in the first wording, and in the picture. */
  const AGAIN = {
    mark: {
      prised: ['The lock hasn’t been touched. The brass frame has, and it curls away from the glass where something flat and strong was pushed in and leaned on.', 'Nobody bothered with the lock. The brass frame is buckled outward, levered open with something flat and strong.'],
      picked: ['There are bright new scratches all round the keyhole, as thin as hairs. Something long and sharp has been poked about in there until the lock gave in.', 'The keyhole is scratched silver at the edges. Somebody tickled this lock open with something long and sharp.'],
      clean: ['You go over the case with your magnifying glass, twice. No scratches and no dents. It was opened as neatly as if it belonged to the thief.', 'The frame is straight and the lock is spotless. However this case was opened, it didn’t leave a mark.'],
    },
    level: {
      ground: ['The hall rug is scuffed, by somebody hurrying in the dark. The marks go across and back, but never as far as the stairs or the front door. The thief kept to the ground floor.', 'You get down on your knees with the magnifying glass. The scuffs on the rug keep well away from the stairs, and well away from the front door. Whatever was taken never left the ground floor.'],
      up: ['The hall rug is scuffed, by somebody hurrying in the dark. Toe marks, no heels, all pointing at the stairs. The thief went up.', 'You get down on your knees with the magnifying glass. The scuffs on the rug cross the hall on tiptoe and stop at the bottom stair. The thief went up.'],
      out: ['The hall rug is scuffed, by somebody hurrying in the dark. The marks lead to the front door, and the rain has blown in on top of them. The thief went outside.', 'You get down on your knees with the magnifying glass. The scuffs on the rug run straight to the front door, and that end of it is spotted with rain. The thief went out into the storm.'],
    },
    touch: {
      dusty: ['One white glove from the display case. When you flick the fingertips, a little cloud of old, dry dust comes off them.', 'A white glove from the display case, or it used to be white. The fingertips are grey with dry dust.'],
      oily: ['One white glove from the display case. The fingertips are black and slippery, and they smell of machine oil.', 'A white glove from the display case, or it used to be white. There’s black machine oil on every fingertip.'],
      damp: ['One white glove from the display case. It’s so wet that you could wring it out.', 'A white glove from the display case. It’s cold and sopping, right up to the wrist.'],
    },
    trait: {
      hair: [v => `The velvet cushion that the treasure sat on, dumped {near}. You turn it to the light, and there’s one ${v} hair stuck in the pile.`, v => `A cushion from the display case, dumped {near}. The velvet has kept hold of a single ${v} hair.`],
      height: [v => v === 'tall' ? 'The clapper from the music room’s burglar bell, found {near}. Somebody unhooked it from nine feet up, without a chair or a stool. The thief is tall.' : 'The clapper from the music room’s burglar bell, found {near}. It’s bundled up in a cushion cover, and the cover has two shoe marks on it. Somebody stood on a cushioned stool to reach the bell. The thief is short.',
        v => v === 'tall' ? 'So that’s why the burglar bell never rang. Its clapper is here, {near}. The bell hangs nine feet up, and none of the chairs had been moved. The thief is tall.' : 'So that’s why the burglar bell never rang. Its clapper is here, {near}, wrapped in a cushion cover with two shoe marks on it. It took a stool and a cushion to reach. The thief is short.'],
      hand: [v => `The cord that ropes off the display case, found {near}. You follow the hurried knot round with your finger. It was wound by somebody ${v}-handed.`, v => `A length of cord from the display case, found {near}. You try to copy the knot, and it only comes out the same if you tie it ${v}-handed.`],
      shoes: [v => `The nameplate from the display case, found {near}. It has been under somebody’s shoe, and it shows ${{ hobnail: 'the rows of little dents that a hobnailed boot makes', smooth: 'one long, smooth smear, without any tread', rubber: 'the crisp criss-cross of a rubber sole' }[v]}.`, v => `A nameplate from the display case, found {near}. The thief stepped on it in the dark, and left ${{ hobnail: 'little dents in rows, from a hobnailed boot', smooth: 'a long smear, as smooth as butter, with no tread', rubber: 'a neat criss-cross, from a rubber sole' }[v]}.`],
      scent: [v => `The dust cloth from the display case, stuffed {near}. You don’t even have to lift it to your nose. It smells of ${v}.`, v => `A dust cloth from the display case, stuffed {near}. Under the smell of polish there’s plenty of ${v}.`],
    },
    metal: {
      true: [{ text: '“The hiding place is made of metal, so go softly. One knock and it will ring like a dinner gong. I will fetch the thing myself, once they have all gone to look for candles.” There’s no name, only a drawing of a magpie’s feather.', lines: ['GO SOFTLY', 'IT IS MADE OF METAL'] }, { text: '“You know the place. Take off your rings before you put it in. They will clink on the metal. Then go back and look as surprised as everybody else.” There’s no name, only a drawing of a magpie’s feather.', lines: ['TAKE OFF YOUR RINGS', 'THEY CLINK ON METAL'] }],
      false: [{ text: '“Do not fret about the noise. There is no metal in the hiding place, so nothing will ring. I will fetch the thing myself, once they have all gone to look for candles.” There’s no name, only a drawing of a magpie’s feather.', lines: ['NOTHING WILL RING', 'IT IS NOT METAL'] }, { text: '“You know the place. It is not made of metal, so you can keep your rings on. Then go back and look as surprised as everybody else.” There’s no name, only a drawing of a magpie’s feather.', lines: ['KEEP YOUR RINGS ON', 'IT IS NOT METAL'] }],
    },
    size: {
      small: [{ text: '“Fetch the tool while they are busy with the pudding. It is small enough for a pocket. Pat the pocket now and then, and look innocent.” There’s no name, only a drawing of a magpie’s feather.', lines: ['FETCH THE TOOL', 'IT FITS A POCKET'] }, { text: '“You will want the tool before nine. Put it in your pocket, where it fits nicely, and sit down again as if nothing had happened.” There’s no name, only a drawing of a magpie’s feather.', lines: ['TOOL BEFORE NINE', 'KEEP IT IN A POCKET'] }],
      big: [{ text: '“Fetch the tool while they are busy with the pudding. No pocket is long enough for it, so wear a coat and walk stiffly.” There’s no name, only a drawing of a magpie’s feather.', lines: ['FETCH THE TOOL', 'NO POCKET WILL DO'] }, { text: '“You will want the tool before nine. It is much too long for a pocket. Keep it up your coat, and do not sit down.” There’s no name, only a drawing of a magpie’s feather.', lines: ['TOOL BEFORE NINE', 'TOO LONG TO POCKET'] }],
    },
    tone: {
      threat: [{ text: '“Say no, and I will ruin you by breakfast. I would not enjoy it. I would still do it.” There’s no name, only a drawing of a magpie’s feather.', lines: ['SAY NO', 'AND I WILL RUIN YOU'] }, { text: '“I know what you are afraid of. Fail me, and it will happen.” There’s no name, only a drawing of a magpie’s feather.', lines: ['FAIL ME', 'AND IT WILL HAPPEN'] }],
      promise: [{ text: '“Say yes, and your wish is granted. I ask for one small thing, and I always pay what I owe.” There’s no name, only a drawing of a magpie’s feather.', lines: ['SAY YES', 'YOUR WISH IS GRANTED'] }, { text: '“I know what you are longing for. Help me tonight, and you shall have it.” There’s no name, only a drawing of a magpie’s feather.', lines: ['HELP ME TONIGHT', 'AND YOU SHALL HAVE IT'] }],
    },
    topic: {
      money: ['A bill, dropped {near}. It’s stamped FINAL DEMAND in red, the name has been snipped out, and there’s a magpie’s feather pinned in the hole. The thief’s weak spot was money.', 'A bill with a hole where the name should be, and a magpie’s feather in the hole. It was dropped {near}. The red stamp says FINAL DEMAND. The thief’s weak spot was money.'],
      past: ['An old photograph, dropped {near}. Somebody has cut one face out of it. On the back, in capitals, it says “I KNOW WHAT HAPPENED”, and there’s a magpie’s feather pinned to the corner. The thief’s weak spot was something in the past.', 'An old photograph with one face missing, dropped {near}. You turn it over. “I KNOW WHAT HAPPENED”, in capitals. There’s a magpie’s feather pinned to the corner. The thief’s weak spot was something in the past.'],
      future: ['A page torn from this year’s calendar, dropped {near}. Somebody has put a ring round one day this week, written “YOUR BIG CHANCE” beside it, and pinned a magpie’s feather through the middle. The thief’s weak spot was something they were hoping for.', 'A calendar page, dropped {near}, with a magpie’s feather pinned through it. There’s a ring round one day this week, and “YOUR BIG CHANCE” beside it. The thief’s weak spot was something they were hoping for.'],
    },
    state: {
      hall: { empty: ['The operator knows your voice by now. “Nine sharp, dear, same as ever. I let it ring and ring, and nobody picked up.” So nobody was in the hall.'], occupied: ['The operator knows your voice by now. “Nine sharp, dear, and somebody picked up straight away. We talked till ten past. It could have been anyone, with that crackle.” So somebody was standing right here.'], pair: ['The operator knows your voice by now. “Nine sharp, dear, and I had two of them on the line, passing the receiver about till ten past. It could have been anyone, with that crackle.” So two people were standing right here.'], unclear: ['The operator knows your voice by now. “No good asking me tonight, dear. The line was down from nine till half past.” No help there.'], passed: ['The operator knows your voice by now. “No answer at nine, dear. When I tried again a few minutes later, somebody fumbled the receiver, breathed at me and hung up.” So somebody stopped here, but not for long.'] },
      library: { empty: ['You touch the reading lamp. It’s stone cold, and it’s still full to the brim with oil. Nobody sat reading here at nine.'], occupied: ['The marks on the reading candle tell the time as well as any clock. It burned from half past eight to half past nine, so somebody was in here for all of it.'], pair: ['The marks on the reading candles tell the time as well as any clock. Two of them burned, side by side, from half past eight to half past nine. Two people were in here for all of it.'], unclear: ['One cup of tea, gone cold. It might have been poured at teatime, or at ten. It doesn’t help.'], passed: ['The reading candle was lit a few minutes after nine and pinched out almost at once. The marks on it don’t lie. Somebody came in, did something quickly and left.'] },
      kitchen: { empty: ['“Floor mopped ten to nine. KEEP OFF till quarter past,” says the slate, and everybody did. There isn’t one footprint in the dried suds.'], occupied: ['“9.00, one cocoa,” says the slate. You put your hand round the mug beside it, and it’s still a little bit warm. Somebody was here.'], pair: ['“9.00, two cocoas,” says the slate. You put a hand round each of the mugs beside it, and they’re both still a little bit warm. Two people were here.'], unclear: ['Somebody has wiped the slate. There’s nothing left on it but a smear of chalk, and nothing about nine o’clock.'], passed: ['“Floor mopped ten to nine. KEEP OFF till quarter past,” says the slate. Somebody didn’t. One line of footprints goes in through the suds and comes straight back out.'] },
      conservatory: { empty: ['The night lilies opened at nine, right on time, and dusted the whole bench with yellow pollen. Nobody has sat in it. The conservatory was empty.'], occupied: ['The night lilies opened at nine, right on time, and dusted the bench with yellow pollen. There’s one clean patch in it, where somebody was sitting.'], pair: ['The night lilies opened at nine, right on time, and dusted the bench with yellow pollen. There are two clean patches in it, close together. Two people were sitting here.'], unclear: ['A window has blown open, and the draught has cleared every speck of the lilies’ pollen away. Whoever was here, or wasn’t, you won’t learn it from the bench.'], passed: ['The night lilies opened at nine, right on time, and dusted the whole bench with yellow pollen. Nobody has sat in it, but a trail of smudges runs in from the door and out again. Somebody hurried through.'] },
      study: { empty: ['You play back the dictating machine. The clock strikes nine, and nobody coughs, nobody moves and nobody speaks. The study was empty.'], occupied: ['You play back the dictating machine. While the clock is striking nine, somebody sneezes and says “Bother.” The crackle hides the voice. But somebody was here.'], pair: ['You play back the dictating machine. While the clock is striking nine, two people carry on chatting. The crackle hides their voices. But two people were here.'], unclear: ['You play back the dictating machine. It ran out of wax before nine, so it stops just when you want it to go on.'], passed: ['You play back the dictating machine. Nine strikes, and the room is empty. Some minutes later there’s a door, a bump, a breath, and the door again. Somebody was in and out.'] },
      attic: { empty: ['The candle by the cot has never been lit, and the dust sheet is as flat as a tablecloth. Nobody was up here at nine.'], occupied: ['The candle by the cot has burned down past its nine o’clock notch, and somebody has sat on the dust sheet. So somebody was up here.'], pair: ['The candle by the cot has burned down past its nine o’clock notch, and there are two dents in the dust sheet, next to each other. So two people were up here.'], unclear: ['The cat has been rolling on the cot. The dust sheet is a mess, and it could mean anything.'], passed: ['Nobody has sat on the dust sheet. But there’s a blob of candle wax, still soft, and fresh footprints to go with it. Somebody came up the ladder a little after nine, and went straight back down.'] },
      boathouse: { empty: ['You read the tide gauge on the post. The boards were under a foot of water at nine, so nobody was standing on them.'], occupied: ['You read the clockwork meter on the lantern. It was lit at half past eight and put out at half past nine. Somebody was down here for all of it.'], pair: ['You read the clockwork meters on the two lanterns. Both were lit at half past eight and put out at half past nine. Two people were down here for all of it.'], unclear: ['The clockwork meter on the lantern has jammed. You tap it, and it stays jammed.'], passed: ['You read the clockwork meter on the lantern. Two minutes, a little after nine, and no more than that. Somebody came and went in a hurry.'] },
    },
    tool: {
      poker: { there: ['The poker is standing in its stand, furry with cold ash. There isn’t a fingermark on it. Nobody has used it tonight.'], gone: ['There’s a poker-shaped gap in the stand, between the tongs and the brush.'] },
      palette: { there: ['You give the palette knife a tug. It’s stuck to the easel with a blob of old paint, so nobody used it tonight.'], gone: ['The groove where the palette knife lives is empty. The brushes, the paints and the turpentine are all still here.'] },
      icepick: { there: ['The long ice pick is stuck in its ice block, and it won’t come out for you either. It hasn’t moved all evening.'], gone: ['The ice block has one neat, deep hole in it, and no long ice pick.'] },
      hatpin: { there: ['Lady Gullwick’s best hat still has its hatpin, and the veil is wound round it as tidily as ever.'], gone: ['Lady Gullwick’s best hat is loose on its peg. There are two small holes in it, and the hatpin is gone.'] },
      key: { there: ['The old skeleton key is on its hook, with the housekeeper’s ribbon still knotted round it. Nobody has touched it. It only fits cases and cupboards, and it shrieks in every lock.'], gone: ['Every key is on its hook but one. The label on the bare hook says “Skeleton, for cases and cupboards. Shrieks in the lock.”'] },
      magnet: { there: ['You rattle the padlock. It holds. The salvage magnet and its long pole aren’t going anywhere.'], gone: ['An open padlock, and an empty bracket on the wall. The salvage magnet and its long pole have gone.'] },
    },
  };
  /* What the guests say the second time round, and after that. second = their greeting on night 2 if they've met Tess, fourth = the same on night 4. */
  const MORE = {
    brine: { second: 'Evening again, lass. The glass is still falling, and there’s worse weather indoors.', fourth: 'Four nights of this, lass. I’d sooner be on the rocks. At least you know where you are with rocks.',
      alone: ['Same as I’d tell a magistrate. At nine I was {in}, {doing}, with nobody for company.', 'I was {in}, lass, {doing}. By myself. I’ve kept worse watches.'],
      pair: ['{in}, with {other}. We sat tight till the lights came back.', 'You can put me {in} at nine, and {other} beside me. We never stirred.'],
      loud: ['It came from the music room, in the dark. A clang you could have heard from the lighthouse.', 'There was a racket in the music room at nine. If that was a burglar, I’ve heard quieter foghorns.'], quiet: ['Nothing from the music room. Flat calm. Whoever it was, they worked without a sound.', 'I had my ear cocked for the music room tonight, and I heard nothing at all. That’s a silent hand.'],
      up: ['Boots or shoes, I couldn’t say, but somebody went up those stairs just after nine, and fast.', 'Somebody ran up the stairs just after nine. I felt it in the boards.'], ground: ['Somebody was moving about on the ground floor in the dark. They kept off the stairs, and no outside door opened till the lights came back.', 'Quick feet, in the dark, down here on the ground floor. They never climbed the stairs, and they never went out.'], out: ['The front door went, and the rain came in. Somebody had business outside.', 'There’s no mistaking that wind. Somebody opened the front door and went out in it.'],
      gossip: ['I say nothing. But {x} had one eye on {t} all through supper.', 'Ask {x} why {ohe} was pacing up and down in front of {t}. I’d like to know myself.', 'It may be nothing, lass. But I heard {x} ask the constable if {t} was insured.'] },
    odette: { second: 'Darling, you came back! I hardly slept. I dreamed I was burgled, and it was only the curtains.', fourth: 'Darling, I’ve packed twice and unpacked twice. One can’t leave in the fourth act.',
      alone: ['I was {in}, darling, {doing}. Without an audience, which is such a waste.', 'Nine o’clock? {in}, {doing}. There wasn’t a soul to clap.'],
      pair: ['{other} was with me, darling, {in}. {oHe} got the whole of my second act.', 'I was {in}, and so was {other}. We held hands when the lights went. Well, I did.'],
      loud: ['Such a crash from the music room! It was at least an octave too low.', 'I heard a clang from the music room, darling. Percussion. I can’t bear percussion.'], quiet: ['I listened to the music room with my whole heart, darling, and heard nothing. Not a note.', 'Whoever was in the music room made less noise than a tenor being asked to pay.'],
      up: ['Somebody flew up the stairs just after nine. It would have been a lovely exit, with better light.', 'There were feet on the stairs, darling, going up, and in such a hurry.'], ground: ['Someone was pattering about on the ground floor in the dark. They didn’t go up, darling, and they didn’t go out.', 'I heard quick little steps down here while it was dark. Not on the stairs, and not through the front door.'], out: ['Someone made an exit, darling. By the front door, into the rain.', 'A gust blew my scarf over my face. Someone had opened the front door and gone out.'],
      gossip: ['I’d never say a word against {x}. But {ohe} hummed all the way round {t}, and I know a guilty hum.', '{x} told me {t} was “wasted in a glass case”. I only repeat it, darling. I don’t judge.', 'Darling, {x} looked at {t} the way I look at the last chocolate.'] },
    quill: { second: 'Miss Arkwright. Good. I’ve lost a beetle, and we’ve all lost a treasure. I’d be glad of help with either.', fourth: 'Ah. You again. I mean that kindly. There are so few of us left to say it to.',
      alone: ['I’ve written it down, to be certain. Nine o’clock, {in}, {doing}. No other specimens present.', 'Let me see. {in}, {doing}. I was alone, unless you count the moths.'],
      pair: ['I have it in my notes. Nine o’clock, {in}, with {other}. {oHe} sat very still. I was impressed.', '{other} was {in}, and so was I. I had reached the third chapter of beetles when the lights went out.'],
      loud: ['There was a clang from the music room at nine. I put it down as “not an insect”.', 'Something in the music room made a very loud noise. Two of my moths fainted. I think they fainted.'], quiet: ['Nothing from the music room at nine. I’d underlined “silence” before I knew why it mattered.', 'The music room was perfectly quiet at nine. A moth makes more noise. I have measured it.'],
      up: ['I wrote “rapid footsteps, stairs, upward” just after nine. I thought at first that it was a cat.', 'Something ran up the stairs just after nine. Two legs, I’m almost certain.'], ground: ['I tracked it by ear, in the dark. Quick steps on the ground floor. None on the stairs, and none out of the door.', 'There was somebody scampering about on the ground floor in the dark. It neither climbed nor left. How interesting.'], out: ['There was a draught from the front door, and a person going out through it. My poor moths.', 'The front door opened. I noted “one departure, on foot, in heavy rain”.'],
      gossip: ['I observe. I don’t accuse. But I observed {x} beside {t} on four separate occasions.', 'It’s only one data point. But {x} asked me how one might carry {t} without breaking it.', 'I happened to be behind a fern. {x} was drawing a little sketch of {t}. It was rather good.'] },
    pottle: { second: 'Here she is. There’s soup, there’s a storm, and there’s a thief about. Have the soup first.', fourth: 'Look at you, you’re worn to a thread. I’ve hidden you a bun, Miss Tess. Nobody’ll pinch that.',
      alone: ['Me? I was {in}, love, {doing}. On my own, with my feet up in spirit.', 'I was {in} at nine, {doing}. There wasn’t anybody with me, love, more’s the pity.'],
      pair: ['{other} was with me, love, {in}. I told {ohim} all about my knees.', 'I was {in}, and {other} was too. We shared a biscuit when the lights went.'],
      loud: ['There was such a crash from the music room, I counted my plates. They were all there.', 'Something went clang in the music room. It wasn’t the dinner gong. I’d know that anywhere.'], quiet: ['Never heard a peep from the music room, and I’d stopped stirring to listen.', 'It was ever so quiet in the music room, love. You could’ve heard a crumb drop.'],
      up: ['Up the stairs they went, bang, bang, bang, just after nine. And not one “excuse me”.', 'I heard feet going up the stairs, love, just after nine. In a terrible hurry.'], ground: ['There was somebody bustling about on the ground floor in the dark. They didn’t use the stairs, and they didn’t go outside.', 'Somebody hurried past down here in the dark, love. They never took the stairs, and they never opened the front door.'], out: ['Out of the front door, love, in this weather! And they left a puddle on my mat.', 'I felt the cold on my ankles. That was the front door, and somebody going out of it.'],
      gossip: ['I’m not one to talk. But {x} asked me what I’d do if I had {t}. I said I’d dust it.', 'You didn’t hear it from me, love. {x} couldn’t eat a bite for looking at {t}.', 'I say as I find. And I found {x} on tiptoe, breathing on the glass in front of {t}.'] },
    crane: { second: 'Hullo again! No wind to speak of, only a hurricane. And another empty case, I hear.', fourth: 'Morning. Evening. Whatever it is. I haven’t slept properly since the second one went.',
      alone: ['Position at nine: {in}, {doing}. No co-pilot.', 'A dull answer, I’m afraid. I was {in}, {doing}, all on my own.'],
      pair: ['Two of us aboard. {other} and me, {in}, the whole five minutes.', 'I was {in} with {other}. I did my impression of an engine. {oHe} did an impression of somebody listening.'],
      loud: ['Something went off in the music room like a backfire. I ducked. Force of habit.', 'Great clang from the music room! I thought we’d lost a wheel.'], quiet: ['I didn’t hear a thing from the music room. Smoothest job I never heard.', 'Not a rattle from the music room, and rattles are what I listen for.'],
      up: ['Steep climb up the stairs, just after nine. Whoever it was didn’t stop for breath.', 'Somebody went up the stairs like a rocket, right after nine.'], ground: ['Somebody was buzzing about at ground level in the dark. They never went up, and they never went out.', 'Fast footsteps on the ground floor while it was dark. They stayed off the stairs, and the front door never opened.'], out: ['Front door open, nose into the wind, and away. Somebody went out.', 'Somebody left by the front door. I wouldn’t have flown in that, and I’d fly in anything.'],
      gossip: ['I feel a rotter for saying so, but {x} wanted to know how much {t} weighs. For luggage, I suppose.', 'It’s probably nothing. {x} bet me five shillings that {t} would be next.', 'I saw {x} tap the glass in front of {t}. Just testing it, {ohe} said. Testing it for what?'] },
    sable: { second: 'You again. The cobweb has gone from your hat. I had grown used to it.', fourth: 'Four treasures. I have valued every one, and nobody has asked me what I think. You may ask.',
      alone: ['I have no witness to offer you. I was {in}, {doing}.', 'At nine I was {in}, {doing}. Alone, and very comfortable.'],
      pair: ['{other} was {in}. So was I. We admired the silence, until {ohe} spoke.', 'I was {in}, and {other} can confirm it, if {ohe} was awake.'],
      loud: ['Something struck metal in the music room, and hard. I winced for the furniture.', 'There was a loud noise in the music room. A person with taste would have used less force.'], quiet: ['The music room gave away nothing. Not a creak. I respect that, a little.', 'I heard no sound from the music room. A careful hand. One so rarely meets one.'],
      up: ['The third step creaked, just after nine. Someone was going up, and quickly.', 'Someone took the stairs at a run, just after nine. Those banisters are two hundred years old.'], ground: ['Someone crossed the ground floor in the dark, quickly. The third step did not creak, and the front door did not open.', 'There were hurried steps on this floor while it was dark. They did not go up. They did not go out.'], out: ['I heard the front door. Someone went out, and let the damp in. Damp is death to veneer.', 'Someone went out by the front door. I heard the rain grow louder, and then softer.'],
      gossip: ['I do not gossip. I merely mention that {x} knows the exact age of {t}. I had told nobody.', '{x} asked me whether {t} could be sold abroad. A curious thing to ask over soup.', 'I notice hands. When {x} stood before {t}, {ohe} kept {ohim}self from touching it. Only just.'] },
    rory: { second: 'Evening, Miss Tess. I’ve wiped my boots and everything. It’s happened again, hasn’t it?', fourth: 'Miss Tess, I’ve started sleeping in the potting shed. The spades don’t go missing.',
      alone: ['I was {in}, miss, {doing}. Nobody saw me. Nobody ever does.', 'Honest, miss, I was {in}, {doing}. All on my own.'],
      pair: ['Me and {other} were {in}, miss. I told {ohim} about my marrow. It’s a big marrow.', 'I was {in}, and so was {other}, miss. {oHe} let me win at noughts and crosses.'],
      loud: ['It went clang in the music room, miss, like somebody dropping a wheelbarrow.', 'There was a horrible big noise from the music room. The dog went under the table. So did I.'], quiet: ['It was dead quiet in the music room, miss. You could have heard a seed come up.', 'I was listening out, miss, and there wasn’t one sound from the music room.'],
      up: ['They went up the stairs, miss, right after nine. I heard every step, and they skipped some.', 'Somebody ran upstairs just after nine. I’d get told off for that.'], ground: ['Somebody was rushing about down here in the dark, miss. They didn’t go up the stairs, and nobody went out of the front door.', 'I heard feet on the ground floor while it was dark. Not on the stairs, miss, and the front door never opened.'], out: ['The front door opened, miss, and somebody ran out. They’ll have trodden on my pansies.', 'Somebody went out of the front door, miss. I could smell the rain.'],
      gossip: ['I shouldn’t say, miss. But {x} was round the back of {t}, looking at how the case is fixed.', '{x} gave me sixpence not to say {ohe}’d been in to look at {t} before breakfast. I’ve still got the sixpence.', 'It’s likely nothing, miss, but {x} asked if my wheelbarrow squeaks. And {ohe} was looking at {t} at the time.'] },
    thrupp: { second: 'Good evening, miss. I regret to announce that there has been another crime.', fourth: 'Good evening, miss. The crime is in the music room, as usual. I have put out a chair for you.',
      alone: ['I was {in} at nine, miss, {doing}. I was not observed, which is generally the aim.', 'I can only offer my word, miss. I was {in}, {doing}, alone.'],
      pair: ['{other} and I were {in}, miss. We conversed. It was permitted, in the circumstances.', 'I was {in}, miss, and {other} was with me until the lights returned.'],
      loud: ['There was a crash from the music room, miss. I have made a note of the time, and of my disappointment.', 'A loud report from the music room, miss. It was not the gong. I am the gong.'], quiet: ['I heard nothing from the music room, miss, and I was listening with some care.', 'There was not a sound from the music room, miss. If I may say so, the thief would make a good footman.'],
      up: ['There were footsteps on the stairs, miss, going up, a little after nine. They were not a member of staff’s idea of footsteps.', 'Someone hastened up the stairs just after nine, miss. The carpet has not recovered.'], ground: ['There was a person in haste on the ground floor, miss, in the dark. They used neither the stairs nor the outer doors.', 'I heard hurried steps on the ground floor, miss, before the lights returned. Nobody went up, and nobody went out.'], out: ['Someone left by the front door, miss. They did not take an umbrella. I counted.', 'The front door was opened, miss, and someone went out into the rain. I have since mopped.'],
      gossip: ['I could not possibly comment, miss. I could mention that {x} has polished {t} twice, uninvited.', 'One tries not to listen, miss. But {x} was heard to say that {t} would “hardly be missed”.', 'I found {x} standing before {t} at half past six, miss. {oHe} said {ohe} was looking for the bathroom.'] },
  };

  const D = { AGAIN, MORE, TONE, TOPIC, WHYS, TIMER, SIGN, PLACE, WEDGE, FATE, GRUDGE, GRAND, ROOMS, STATES, SPOTS, POKES, STAND, TOOLS, MARKS, FITS, HIDES, LEVELS, TOUCH, METAL, METAL_LAST, SIZE, TRAITS, SUSPECTS, TREASURES, LADY, GADGETS, TWISTS, COUNTS };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
