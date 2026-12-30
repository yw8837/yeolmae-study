// One picture for every choice in the first three Korean listening scenes.
// Only literal editor-authored strings are used to build these SVGs.
(()=>{
  "use strict";
  // Shared pictures generated from graded-ko.js by tools/build.py.
  const common={
    "손을": "<path fill=\"#ffc795\" d=\"M23 47L21 26C20 18 31 17 32 25L34 39L33 16C33 8 44 8 44 16L45 38L46 13C47 6 57 7 57 15L56 40L60 23C62 15 72 18 71 26L68 55Q68 68 58 75L58 81H32L31 75Q25 72 20 63L10 49C6 42 15 36 21 44Z\"/><path stroke=\"none\" fill=\"#ef9d6c\" d=\"M67 36L66 55Q66 68 56 74L56 79H34L33 76Q59 74 61 56Z\"/><path d=\"M22 46Q36 51 36 64M40 51Q49 47 58 50\" stroke=\"#b66043\"/><path d=\"M26 27L27 37M38 18L39 31M51 16L51 29\" stroke=\"#ffe4b7\" stroke-width=\"3.6\"/>",
    "발을": "<path d=\"M17 41C19 29 34 25 46 31C59 37 66 46 57 57C50 66 57 76 46 80C37 84 25 78 25 67C25 57 14 53 17 41Z\" fill=\"#ffc794\"/><path fill=\"#e9976a\" stroke=\"none\" d=\"M54 39Q64 48 55 57C48 65 56 75 45 79Q36 82 30 75C45 77 43 69 45 60Q46 55 51 50Q55 46 54 39Z\"/><ellipse cx=\"26\" cy=\"17.5\" rx=\"9\" ry=\"10\" fill=\"#ffc794\"/><ellipse cx=\"45\" cy=\"16\" rx=\"6.6\" ry=\"7.6\" fill=\"#ffc794\"/><ellipse cx=\"59\" cy=\"21\" rx=\"5.5\" ry=\"6.7\" fill=\"#ffc794\"/><ellipse cx=\"69.5\" cy=\"30\" rx=\"5\" ry=\"6\" fill=\"#ffc794\"/><ellipse cx=\"75\" cy=\"42\" rx=\"4.5\" ry=\"5.2\" fill=\"#ffc794\"/><path d=\"M23 44Q24 36 33 35M22 17L23 14\" stroke-width=\"4\" stroke=\"#ffe8bf\"/>",
    "얼굴을": "<path fill=\"#ffb982\" d=\"M20 42C5 34 3 59 19 59H71C87 59 85 34 70 42Z\"/><path fill=\"#ffd29c\" d=\"M45 11C24 11 14 25 15 47Q13 78 45 80Q77 78 75 47C76 25 66 11 45 11Z\"/><path d=\"M15 43C10 22 28 9 46 9C67 9 79 25 75 43Q65 41 60 27Q53 37 40 36L43 28Q32 40 15 43Z\" fill=\"#784729\"/><path d=\"M24 24Q31 16 43 16\" stroke-width=\"4\" stroke=\"#b87642\"/><g fill=\"#ef9377\" stroke=\"none\"><ellipse cx=\"25\" cy=\"60\" rx=\"6.5\" ry=\"4\"/><ellipse cx=\"65\" cy=\"60\" rx=\"6.5\" ry=\"4\"/></g><g fill=\"#483329\" stroke=\"none\"><ellipse cx=\"32\" cy=\"48\" rx=\"3.6\" ry=\"5\"/><ellipse cx=\"58\" cy=\"48\" rx=\"3.6\" ry=\"5\"/></g><path d=\"M44 53Q40 58 46 57M35 64Q45 74 55 64\"/>",
    "신발을": "<path fill=\"#fff4d8\" d=\"M10 57L80 55Q84 68 76 70Q53 76 12 71Q8 70 10 57Z\"/><path fill=\"#599fdb\" d=\"M10 60L11 31Q11 24 17 26Q29 36 37 24Q41 19 45 24L58 42L72 46Q82 49 81 60C71 66 30 64 10 60Z\"/><path d=\"M11 44Q23 43 27 62L10 60Z\" fill=\"#f59362\"/><path d=\"M55 63Q54 50 63 44L73 46Q82 49 81 60Q73 64 55 63Z\" fill=\"#fff9ef\"/><path d=\"M24 38Q31 40 36 34L51 51\" stroke=\"#336daa\" stroke-width=\"3\"/><path d=\"M44 28L36 33M49 35L41 40M54 42L46 47\" stroke=\"#fff9e9\" stroke-width=\"5\"/><path d=\"M17 66H30M64 68L74 66\" stroke=\"#dcaa6b\" stroke-width=\"2\"/>",
    "양말을": "<path d=\"M28 11H53V45Q54 52 45 57L26 68C13 75 3 59 14 51L28 42Z\" fill=\"#f8b648\"/><path fill=\"#f37861\" d=\"M28 42Q41 42 43 58L26 68Q26 53 14 51Z\"/><path d=\"M31 25H49M31 32H49\" stroke=\"#fff2c4\" stroke-width=\"4\"/><rect x=\"26\" y=\"10\" width=\"29\" height=\"11\" rx=\"3.5\" fill=\"#f37a5c\"/><path fill=\"#ffca56\" d=\"M52 20H77V55Q78 63 70 68L50 80C36 86 26 71 38 62L52 52Z\"/><path fill=\"#f37861\" d=\"M38 62Q51 64 50 80C36 86 26 71 38 62ZM77 46Q61 50 65 71L70 68Q78 64 77 55Z\"/><path d=\"M55.5 36H73.5M55.5 43H73.5\" stroke=\"#fff5c7\" stroke-width=\"4\"/><rect x=\"50\" y=\"19\" width=\"29\" height=\"11\" rx=\"3.5\" fill=\"#f37a5c\"/><path d=\"M43 68Q39 70 40 73\" stroke=\"#ffc2a0\" stroke-width=\"3\"/>",
    "장갑을": "<path d=\"M22 68L12 43Q5 19 19 15Q33 10 38 32L40 39Q42 27 49 31Q57 34 49 49L44 63Z\" fill=\"#e8554b\"/><path d=\"M16 33Q13 24 20 21\" stroke=\"#ffa48d\" stroke-width=\"4\"/><path d=\"M18 63L44 57L47 69L22 75Q19 75 18 63Z\" fill=\"#ffcc68\"/><path fill=\"#f56c58\" d=\"M45 68Q35 60 33 51C27 36 40 34 45 46L50 24Q54 8 69 12Q84 16 78 36L69 73Z\"/><path d=\"M76 26Q72 47 57 66L67 69Z\" fill=\"#d74645\" stroke=\"none\"/><path d=\"M55 30Q56 20 63 19\" stroke=\"#ffb299\" stroke-width=\"4\"/><path stroke=\"#fff4c9\" stroke-width=\"3.5\" d=\"M60 35L56 53M49 39L67 49M51 50L65 38\"/><path d=\"M42 63L71 69L69 79Q68 82 65 81L41 76Q38 75 39 72Z\" fill=\"#ffcd68\"/><path d=\"M48 66L46 74M55 68L53 76M62 70L60 78\" stroke=\"#d79235\" stroke-width=\"2\"/>",
    "미끄럼틀을": "<path d=\"M18 79L30 29M32 80L41 30\" stroke=\"#b67a45\" stroke-width=\"5\"/><path d=\"M23 57H36M20 69H34M27 45H38\" stroke=\"#bd8654\" stroke-width=\"4\"/><path d=\"M27 31V17Q27 12 33 12H42Q48 12 48 18V28\" stroke=\"#e96b53\" stroke-width=\"5\"/><path d=\"M42 26C49 26 51 42 61 55Q70 67 80 67V77C62 78 52 61 42 42L35 29Z\" fill=\"#6db7dd\"/><path d=\"M43 31Q57 65 76 71\" stroke=\"#c4edeb\" stroke-width=\"3.5\"/><path d=\"M11 80H80\" stroke=\"#89b977\" stroke-width=\"3\"/>",
    "공을": "<circle cx=\"45\" cy=\"45\" r=\"32\" fill=\"#ffd25d\"/><path d=\"M45 13Q68 28 45 45Q30 62 45 77A32 32 0 0 1 13 45Q29 49 45 45Q59 28 45 13Z\" fill=\"#ee6855\" stroke=\"none\"/><path d=\"M45 13Q21 26 45 45Q69 63 45 77\"/><path d=\"M13 45Q30 63 45 45Q62 29 77 45\"/><path d=\"M25 28Q30 21 37 20\" stroke=\"#fff2b5\" stroke-width=\"5\"/><circle cx=\"45\" cy=\"45\" r=\"32\"/>",
    "자전거를": "<circle cx=\"23\" cy=\"62\" r=\"15\" fill=\"#fbf2d6\"/><circle cx=\"67\" cy=\"62\" r=\"15\" fill=\"#fbf2d6\"/><path d=\"M23 62L36 38L49 62H23L58 39L67 62M36 38H57M33 32L36 38M57 39L54 26H66\" stroke=\"#5aaca1\" stroke-width=\"4\"/><path d=\"M28 31H39\" stroke=\"#9f6e46\" stroke-width=\"5\"/><circle cx=\"49\" cy=\"62\" r=\"4\" fill=\"#e0ad5b\"/><path d=\"M49 62L54 70H59\" stroke-width=\"3\"/><path d=\"M54 26V20H63\" stroke=\"#8a9c9a\" stroke-width=\"3\"/>",
    "의자에": "<path fill=\"#be7441\" d=\"M22 36H30V72H22ZM51 35H58V67H51ZM66 49H74V76H66ZM31 55H40V81H31Z\"/><path fill=\"#e7a552\" d=\"M17 48V21Q17 16 22 16Q26 16 26 21V47ZM51 44V13Q51 9 55 9T59 13V45Z\"/><path fill=\"#fac26a\" d=\"M14 19Q14 15 18 15L56 10Q62 9 62 14V24L15 31Z\"/><path d=\"M21 21L51 17\" stroke=\"#ffe7ab\" stroke-width=\"3.8\"/><path fill=\"#60bcac\" d=\"M17 45L57 39L75 51V58L35 66L17 52Z\"/><path fill=\"#8fd6b7\" d=\"M17 45L57 39L75 51L35 59Z\"/><path d=\"M35 59V66M28 47L51 44\" stroke-width=\"2.2\"/>",
    "밥을": "<path d=\"M30 67V77Q45 83 60 77V67Z\" fill=\"#4c9cc8\"/><path fill=\"#fffdf4\" d=\"M12 45Q9 33 20 30Q20 22 29 21Q31 13 41 16Q48 8 55 17Q65 14 67 24Q76 25 76 34Q83 37 78 45Q46 59 12 45Z\"/><path d=\"M22 38L25 35M34 26L36 29M45 22L49 21M57 29L60 32M67 37L66 35M39 37L43 36\" stroke=\"#d1b68f\" stroke-width=\"3.2\"/><path d=\"M9 41Q45 50 81 41C79 62 65 74 45 74S11 62 9 41Z\" fill=\"#69b8db\"/><path d=\"M16 55Q52 81 77 47Q72 69 50 72Q29 74 16 55Z\" fill=\"#3f85ba\" stroke=\"none\"/><path d=\"M10 41Q45 50 80 41L79 49Q45 57 11 49Z\" fill=\"#e6f8fa\" stroke-width=\"2.2\"/><path d=\"M23 56Q25 61 32 63\" stroke=\"#afedee\" stroke-width=\"4\"/>",
    "빵을": "<path fill=\"#d17c38\" d=\"M23 21L44 12C65 4 89 20 78 39L74 43V66L53 77L36 61Z\"/><path d=\"M48 15Q67 16 68 35M57 13Q75 16 77 31\" stroke=\"#f4af54\" stroke-width=\"4\"/><path d=\"M57 49L74 43M57 58L68 54\" stroke=\"#a85b31\" stroke-width=\"2.4\"/><path d=\"M15 49C4 42 9 20 31 19C53 15 66 29 58 45L55 48V73Q55 78 50 78H20Q15 78 15 73Z\" fill=\"#f2a54d\"/><path d=\"M21 45C9 33 24 24 35 25C50 24 60 36 49 45V71H21Z\" fill=\"#ffebbc\" stroke=\"#c87c3d\" stroke-width=\"2\"/><path d=\"M26 35Q31 29 39 32\" stroke=\"#fff9df\" stroke-width=\"4\"/><path d=\"M29 48L30 47M41 56L42 55M30 63L31 62\" stroke=\"#edc483\" stroke-width=\"4\"/>",
    "물을": "<path d=\"M45 9C42 24 19 42 19 57C19 72 30 81 45 81C60 81 71 72 71 57C71 42 48 24 45 9Z\" fill=\"#61c8ee\" stroke=\"#325473\" stroke-width=\"2.8\"/><path d=\"M27 71C49 80 65 59 60 39Q69 51 69 58C67 81 40 85 27 71Z\" fill=\"#348ed6\" stroke=\"none\"/><path d=\"M29 54Q30 47 39 36\" stroke=\"#e2f9ff\" stroke-width=\"6\"/><circle cx=\"30\" cy=\"63\" r=\"3\" fill=\"#e2f9ff\" stroke=\"none\"/><path d=\"M68 13Q70 20 77 22Q70 22 68 31Q66 22 59 22Q66 21 68 13Z\" fill=\"#97dcf3\" stroke=\"#4789b6\" stroke-width=\"2\"/>",
    "우유를": "<path d=\"M16 34L29 18H62L74 34V74L58 81H16Z\" fill=\"#fffef5\"/><rect x=\"29\" y=\"9\" width=\"33\" height=\"10\" rx=\"2\" fill=\"#62b4e6\"/><path d=\"M16 34L29 18H62L58 34Z\" fill=\"#d1edf6\"/><path d=\"M58 34L62 18L74 34V74L58 81Z\" fill=\"#89c9e5\"/><path fill=\"#57ace0\" d=\"M16 67Q26 63 36 68T58 68V81H16Z\"/><path fill=\"#338dbf\" d=\"M58 68L74 61V74L58 81Z\"/><path d=\"M37 40Q55 61 37 62Q19 61 37 40Z\" fill=\"#76c5ed\" stroke-width=\"2.2\"/><path d=\"M33 54L34 52M29 27L46 27\" stroke=\"#fff\" stroke-width=\"3.5\"/><path d=\"M64 42L68 40M64 49L68 47\" stroke=\"#4a90b3\" stroke-width=\"2.5\"/>",
    "주스를": "<circle cx=\"65\" cy=\"29\" r=\"16\" fill=\"#ffa034\"/><circle cx=\"65\" cy=\"29\" r=\"11.5\" fill=\"#ffbd46\" stroke=\"#fff2bb\" stroke-width=\"2.6\"/><path d=\"M65 19V39M55 29H75M58 22L72 36M72 22L58 36\" stroke=\"#fff0b9\" stroke-width=\"1.8\"/><path d=\"M24 29L29 10H49Q53 10 53 16H34L30 32\" fill=\"#57b69e\"/><path d=\"M14 29H66L60 75Q58 80 40 80Q22 80 20 75Z\" fill=\"#edf8f8\"/><path d=\"M19 39Q32 42 43 39Q54 36 61 39L56 72Q40 77 24 72Z\" fill=\"#ffa12e\" stroke=\"none\"/><path d=\"M19 39Q32 42 43 39Q54 36 61 39\" stroke=\"#ce6e26\" stroke-width=\"2.1\"/><path d=\"M23 31L26 57\" stroke=\"#fff\" stroke-width=\"4.1\"/><path d=\"M45 52L47 47L53 50L51 55ZM32 61L38 57L42 63L36 67Z\" fill=\"#ffd773\" stroke=\"none\"/>"
  };
  const ink="#3f3140", skin="#ffc48e", hair="#543c39", pink="#ff8f91", orange="#ff8246";
  const red="#ef4e51", gold="#ffd356", blue="#5aa3fb", mint="#66d5ca", ice="#bbebff", white="#fff";
  const path=(d,fill="none",stroke=ink,w=2.6)=>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}"/>`;
  const dot=(x,y,r,fill,stroke=ink,w=2.5)=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const box=(x,y,w,h,r,fill,stroke=ink)=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const turn=(op,body)=>`<g transform="${op}">${body}</g>`;
  const spot=(x,y,r,c)=>dot(x,y,r,c,"none");
  const glint=(x,y)=>turn(`translate(${x} ${y})`,path("M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8Z",gold,ink,1.7));
  const child=(coat,style)=>{
    const cap=style===1?"M-20 1Q-27-13-10-20Q3-24 13-20Q24-14 20 1Q14-2 13-7Q5-5 0-13Q-7-5-20 1Z":
      "M-20 1Q-24-16-7-20L-9-24L3-21Q23-20 20 0L14-6L9-3L6-10Q1-5-4-6L-6-12Q-9-4-20 1Z";
    return path("M-23 39Q-22 12 0 13Q22 12 23 39Z",coat)+
      path("M-7 15Q0 28 7 15",white)+dot(-19,2,4,skin)+dot(19,2,4,skin)+
      dot(0,-1,20,skin)+path(cap,hair)+spot(-8,2,2.3,ink)+spot(8,2,2.3,ink)+
      spot(-13,7,2.8,pink)+spot(13,7,2.8,pink)+path("M-4 7Q0 12 4 7");
  };
  const boot=path("M0 0H25V29Q23 34 35 35Q44 36 44 47V51H0Z",gold)+
    box(-1,-4,27,8,3,orange)+path("M0 46H44V52H0Z",orange)+path("M6 10V24","none",white,3.5);
  const marble=c=>dot(0,0,16,c)+path("M-13-7Q-3 8 13 5Q0 21-13-7Z",white,"none")+spot(6,-7,3,white);
  const down=path("M0 0V22M-9 14L0 23L9 14","none",red,6);
  const slip=path("M6 52Q7 45 16 44L46 48Q54 46 57 39Q61 37 65 41L72 61Q73 71 61 72L16 73Q4 72 6 52Z",blue)+
    path("M6 63Q35 66 71 59L72 65Q72 72 62 72L15 73Q6 73 6 63Z",white)+
    path("M19 53L23 46M29 54L33 47","none",white,3);
  const foodFace=path("M14 35Q11 12 43 10Q75 12 72 44Q76 73 46 77Q17 76 14 52Z",skin)+
    path("M13 42Q7 16 28 11L27 6L43 9Q77 5 73 43Q62 35 60 23L54 30L46 21Q37 33 26 32L28 24Q23 35 13 42",hair)+
    spot(24,51,5,pink)+spot(62,51,5,pink)+path("M25 43Q30 37 35 43M50 43Q55 37 60 43");
  const pictures={
    "씻어요":box(8,20,12,39,3,mint)+path("M20 30H48Q62 30 62 44V50H48V45Q48 42 44 42H20Z",ice)+
      box(32,18,8,12,2,mint)+box(23,13,26,7,3,red)+box(45,47,20,7,2,mint)+
      path("M55 59Q68 75 55 79Q42 75 55 59Z",blue)+path("M36 63L36 71M73 57L77 65","none",blue,4)+glint(76,30),
    "수건으로":path("M24 14H64Q76 14 76 26V66H47Z",blue)+
      path("M15 75V24Q15 14 25 14H63Q52 14 52 26V75Z",ice)+
      path("M17 57H50M17 65H50","none",blue,4)+path("M7 28H14M55 28H83","none",ink,5)+
      path("M19 75V80M26 75V80M33 75V80M40 75V80M47 75V80","none",blue,3),
    "닦아요":path("M14 69L29 35L69 38L83 72L47 78Z",mint)+
      path("M17 58L30 30L70 37L74 61L49 69Z",ice)+
      path("M40 8L36 23L25 35Q21 42 29 43L39 37L33 51Q31 58 39 58L46 57Q57 62 62 51L66 29L70 15",skin)+
      path("M39 57L45 43M47 57L52 44M55 56L59 45")+glint(13,40)+
      path("M7 54H13M8 62H13","none",blue,3),
    "휴지로":path("M14 23V67Q14 79 38 79Q63 79 63 67V22Z",white)+
      path("M38 35Q59 34 63 23Q62 47 78 55V71Q63 64 43 66Z",white)+
      path("M43 50Q57 47 70 50","none","#8cacca",2)+
      `<ellipse cx="38" cy="23" rx="24" ry="12" fill="#f5faff"/><ellipse cx="38" cy="23" rx="9" ry="5" fill="#c59167"/>`,
    "손수건으로":turn("rotate(12 45 45)",box(14,14,62,62,6,pink)+box(21,21,48,48,3,"#ffe9e3","none")+
      path("M29 21V69M45 21V69M61 21V69M21 29H69M21 45H69M21 61H69","none","#f4adac",3)+
      path("M76 48L48 76V53Q48 48 53 48Z",red)+glint(35,37)),
    "신어요":slip+turn("translate(53 7)",down),
    "장화를":turn("translate(8 15)",boot)+turn("translate(32 25)",boot),
    "벗어요":turn("translate(4 4)",slip)+turn("translate(49 31) scale(1 -1)",down),
    "그네를":path("M8 80L21 13H69L82 80","none",ink,8)+path("M8 80L21 13H69L82 80","none",blue,3.5)+
      path("M33 14L25 62M58 14L53 62","none",ink,3)+box(18,60,44,9,4,red)+
      dot(33,14,4,gold)+dot(58,14,4,gold)+path("M64 60Q71 54 71 49M68 67Q75 61 75 56","none",orange,3),
    "타요":turn("translate(45 33) scale(.91)",child(gold,0))+
      path("M13 57Q12 52 18 53L71 57Q78 57 76 63L72 70Q71 76 62 76H22Q12 76 13 57Z",red)+
      dot(26,75,9,ink)+dot(61,75,9,ink)+spot(26,75,4,white)+spot(61,75,4,white)+
      path("M13 55L21 41L23 55M67 54L64 45","none",ink,4)+path("M7 44H14M5 51H10","none",blue,3),
    "시소를":path("M25 77L40 41H50L65 77Z",blue)+
      turn("rotate(-24 45 46)",box(5,40,80,11,5,gold)+path("M24 40V27H16M66 40V27H74","none",ink,4)+
        box(6,35,14,7,3,red)+box(70,35,14,7,3,red))+dot(45,46,7,orange),
    "굴려요":path("M6 76H84","none","#b99674",4)+dot(56,51,23,orange)+
      path("M44 32Q49 59 77 59M32 50Q49 48 64 30M69 70Q67 55 77 42","none",ink,2.4)+
      path("M20 34Q43 2 77 22M73 12L78 22L67 24","none",blue,4)+path("M6 47H24M10 57H26","none",blue,3),
    "바퀴를":dot(45,45,36,"#39455b")+dot(45,45,25,ice)+
      path("M45 20V70M20 45H70M28 28L62 62M28 62L62 28","none",ink,3.6)+dot(45,45,9,gold)+
      path("M26 22Q34 15 43 15","none","#7a8ba6",4),
    "구슬을":turn("translate(46 26)",marble(mint))+turn("translate(63 60)",marble(blue))+
      turn("translate(25 57)",marble(pink))+glint(16,25)+glint(74,31),
    "친구와":turn("translate(25 42) scale(.83)",child(blue,0))+
      turn("translate(65 42) scale(.83)",child(orange,1))+
      path("M45 26Q27 13 39 9Q43 8 45 12Q47 8 51 9Q63 13 45 26Z",red),
    "손을 잡아요":path("M8 15L25 8L44 39Q51 54 37 59Q23 65 19 46Z",skin)+
      path("M82 15L64 8L46 34L31 47Q22 56 35 61L48 66Q59 69 65 52Z","#edaa79")+
      path("M39 34L51 43Q55 49 49 51L40 48M35 61L43 54M44 65L51 59","none",ink,3)+
      path("M7 17L25 7L34 20L14 30Z",blue)+path("M82 16L64 7L55 20L76 30Z",gold)+
      path("M30 70L26 78M44 73V82M57 72L63 79","none",red,3),
    "엄마와":turn("translate(37 36) scale(1.14)",
      path("M-21-6Q-27 6-27 25Q0 36 28 25Q24-5 20-10Z",hair)+child(mint,1))+
      turn("translate(67 56) scale(.66)",child(gold,0)),
    "아빠와":turn("translate(37 36) scale(1.14)",child(blue,0)+
      path("M-7 12Q-3 9 0 10Q5 9 8 12Q4 17 0 14Q-3 17-7 12Z",hair))+
      turn("translate(67 56) scale(.66)",child(gold,1)),
    "밀어요":box(54,14,28,59,4,gold)+box(63,15,10,19,1,orange,"none")+
      path("M6 20L22 16L30 37L41 32L48 18Q51 15 54 19V52Q53 61 43 63L7 68Z",skin)+
      path("M17 41L35 43M14 52L35 50M41 32V44M8 32L10 51","none","#c07956",2.7)+
      path("M24 79H46M39 74L46 79L39 84","none",blue,3.7),
    "앉아요":path("M14 24V62H65M18 62V80M59 62V80","none",ink,8)+
      path("M14 24V62H65M18 62V80M59 62V80","none","#be8654",3)+
      path("M34 48H62Q73 48 73 60V74H59V63H30Q22 62 22 54Z",blue)+
      path("M22 53V38Q23 26 36 28L50 39V54Z",gold)+
      dot(39,20,15,skin)+path("M24 21Q19 8 34 5Q48 1 54 13L38 12Q36 24 24 21Z",hair)+
      spot(47,21,2.4,ink)+path("M36 37L49 46H61","none",ink,6)+path("M36 37L49 46H61","none",skin,3)+box(58,74,22,8,3,red),
    "바닥에":path("M8 61L24 39H66L82 61V76H8Z","#d39459")+path("M8 61H82M24 39L32 61V76M49 39L57 61V76M17 49H72")+
      path("M45 8V37M33 26L45 39L57 26","none",red,6),
    "방석에":path("M13 28Q45 11 77 28Q84 33 79 45Q85 61 74 67Q43 74 16 67Q5 62 11 46Q4 35 13 28Z",pink)+
      path("M11 46Q45 63 79 45M22 30L28 36M28 30L22 36M59 31L65 37M65 31L59 37M42 41L48 47M48 41L42 47","none",ink,2.4),
    "먹어요":foodFace+path("M32 53Q43 49 52 53Q54 69 43 69Q32 69 32 53Z",ink)+
      path("M36 64Q43 59 50 64Q42 72 36 64",pink,"none")+
      path("M54 59L83 70","none",ink,7)+path("M54 59L83 70","none",blue,3)+
      turn("rotate(18 55 59)",`<ellipse cx="55" cy="59" rx="10" ry="5" fill="${ice}"/>`),
    "떡을":path("M6 54Q45 45 84 54L76 69Q47 83 14 69Z",ice)+
      `<ellipse cx="45" cy="54" rx="39" ry="14" fill="#e9f9ff"/>`+
      path("M14 49Q14 29 34 32Q46 32 48 49Q37 64 14 49Z",mint)+
      path("M43 47Q46 28 65 32Q80 35 76 50Q59 63 43 47Z",pink)+
      path("M27 30Q30 10 48 12Q64 13 62 31Q41 43 27 30Z",white)+
      path("M27 30Q42 26 62 31M43 47Q64 44 76 50M16 48Q29 43 42 48","none","#936449",1.8),
    "마셔요":foodFace+dot(43,55,4,pink)+path("M44 55L52 54L64 70","none",ink,4)+
      path("M50 62L54 83H77L81 62Z",mint)+box(48,60,35,6,2,ice)+path("M60 70L61 78","none",white,3)
  };
  function render(text){
    const image=Object.hasOwn(common,text)?common[text]:Object.hasOwn(pictures,text)?pictures[text]:null;
    return !image?"":`<svg viewBox="0 0 90 90" class="ear-picture" aria-hidden="true" stroke="${ink}"
      stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none">${image}</svg>`;
  }
  window.ListeningPictures=Object.freeze({render});
})();
