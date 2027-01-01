// 이야기, 나라, 악당, 대사, 수치가 모두 모인 파일
export const HEROES={
 maru:{name:'마루',weapon:'윷가락 방망이',skill:'돌려치기',ult:'윷이야!',col:'#f0483c',hp:110,spd:3.7,dmg:[8,8,15],rng:1.55,dur:[.3,.3,.44],desc:'힘, 빠르기, 거리가 고르게 좋아요'},
 bora:{name:'보라',weapon:'줄팽이',skill:'팽이 던지기',ult:'팽이 한마당',col:'#f0a81e',hp:92,spd:4.5,dmg:[6,6,7,13],rng:1.6,dur:[.21,.21,.21,.36],desc:'가장 빠르고 네 번 이어 때려요'},
 deokgu:{name:'덕구',weapon:'왕딱지',skill:'배치기 돌진',ult:'왕딱지 뒤집기',col:'#4ab04a',hp:145,spd:3.05,dmg:[14,22],rng:1.5,dur:[.44,.56],desc:'느리지만 가장 세고 튼튼해요'},
 haneul:{name:'하늘',weapon:'방패연',skill:'바람 날리기',ult:'회오리 연',col:'#3a9af0',hp:96,spd:3.8,dmg:[7,7,12],rng:2.35,dur:[.32,.32,.44],desc:'멀리서 때리고 바람을 날려요'}};
export const HK=Object.keys(HEROES);
export const ITEMS={food:{name:'간식',msg:'체력 회복'},candy:{name:'별사탕',msg:'필살기 힘 채움'},shoe:{name:'번개 신발',msg:'빨라짐'},fist:{name:'불주먹',msg:'힘이 두 배'},shield:{name:'냄비 뚜껑',msg:'세 번 막아 줌'},coin:{name:'동전',msg:'점수'},heart:{name:'태엽 하트',msg:'다시 일어날 기회 +1'}};
// 작은 악당
export const FOES={
 can:{name:'깡통 졸병',hp:34,spd:1.9,dmg:7,r:.45,rng:1.1,mv:['punch'],pt:100,say:['깡! 덤벼!','찌그러뜨려 주마!','남작님 만세!']},
 sling:{name:'새총 인형',hp:26,spd:2,dmg:7,r:.4,rng:5,far:1,mv:['peb'],pt:140,say:['조준… 발사!','멀리서 쏘면 안 아프지?','피해 봐라!']},
 bomb:{name:'투덜 폭탄',hp:22,spd:2.5,dmg:18,r:.4,rng:1,mv:['fuse'],pt:160,say:['나 지금 화났어!','터진다, 터져!','셋, 둘, 하나!']},
 jar:{name:'버럭 항아리',hp:46,spd:1.7,dmg:11,r:.55,rng:4.5,mv:['charge','punch'],pt:180,say:['버럭! 굴러간다!','뚜껑 열렸다!','비켜, 비켜!']},
 mummy:{name:'붕대 고양이',hp:40,spd:2.2,dmg:8,r:.5,rng:4,mv:['band','punch'],pt:180,say:['꽁꽁 묶어 주마!','천 년 만에 산책이다냥','가만있어!']},
 octo:{name:'가면 문어',hp:42,spd:1.9,dmg:11,r:.55,rng:5,mv:['pop','punch'],pt:190,say:['숨바꼭질할래?','까꿍!','여덟 대 맞아라!']},
 bag:{name:'바게트 기사',hp:48,spd:1.9,dmg:12,r:.45,rng:3.2,mv:['lunge','punch'],guard:1,pt:200,say:['바삭하게 찔러 주지!','정면은 못 뚫는다!','결투를 신청한다!']},
 dog:{name:'핫도그 악동',hp:44,spd:2.1,dmg:9,r:.5,rng:4.5,mv:['mus','punch'],pt:190,say:['머스터드 받아라!','미끌미끌하지?','뜨거울 때 덤벼!']},
 peng:{name:'태엽 펭귄',hp:46,spd:1.8,dmg:11,r:.55,rng:5.5,mv:['charge','snow'],pt:200,say:['쭉 미끄러진다!','태엽 감았다, 삐빅!','눈덩이 맛 좀 봐!']}};
export const BOSSES={
 b_jar:{name:'김장독 대왕',k:'jar',s:1.75,hp:430,dmg:13,spd:1.5,r:1,mv:['charge','slam','sum'],min:['jar','can'],say:['김치 국물 맛 좀 봐라!','구른다, 비켜라!','얘들아, 나와라!'],hurt:'뚜껑이… 들썩…!'},
 b_jang:{name:'심술 장승',k:'jang',s:1.15,hp:720,dmg:15,spd:1.5,r:1.1,mv:['slam','rocket','rain','sum'],min:['jar','sling'],say:['이 마을은 내 것이다!','머리 조심해라!','주먹 나간다!'],hurt:'금이 갔잖아!'},
 b_scor:{name:'태엽 전갈',k:'scor',s:1.25,hp:460,dmg:13,spd:2,r:1,mv:['charge','fan','sum'],min:['mummy','bomb'],say:['꼬리 침 나간다!','모래 속에서 왔지!','집게로 꼬집는다!'],hurt:'태엽이 삐걱!'},
 b_sph:{name:'심술 스핑크스',k:'sph',s:1.2,hp:760,dmg:15,spd:1.4,r:1.2,mv:['beam','slam','fan','sum'],min:['mummy','can'],say:['수수께끼다. 누가 질까?','눈에서 빛이 나간다!','내 낮잠을 깨우다니!'],hurt:'내 코! 또 내 코!'},
 b_pizza:{name:'빙글 피자 대장',k:'pizza',s:1.25,hp:480,dmg:13,spd:2,r:1,mv:['spin','fan','sum'],min:['octo','sling'],say:['빙글빙글 돌아 볼까?','토핑 발사!','도우처럼 늘려 주마!'],hurt:'치즈가 늘어난다!'},
 b_octo:{name:'가면 문어 대왕',k:'octo',s:2.1,hp:780,dmg:15,spd:1.5,r:1.2,mv:['pop','rain','spin','sum'],min:['octo','bomb'],say:['축제의 주인공은 나!','물 위는 내 무대다!','먹물 비가 온다!'],hurt:'내 가면은 안 돼!'},
 b_crab:{name:'크루아상 집게',k:'crab',s:1.25,hp:500,dmg:13,spd:2.1,r:1,mv:['charge','slam','sum'],min:['bag','can'],say:['겹겹이 단단하지!','버터 바른 집게다!','옆으로 간다!'],hurt:'부스러기가 떨어져!'},
 b_eif:{name:'철탑 로봇',k:'eif',s:1.2,hp:800,dmg:16,spd:1.5,r:1.1,mv:['beam','slam','rocket','sum'],min:['bag','sling'],say:['내가 제일 높다!','불빛 쇼를 시작하지!','밟히기 싫으면 비켜!'],hurt:'나사가 풀렸어!'},
 b_burg:{name:'햄버거 대장',k:'burg',s:1.3,hp:520,dmg:14,spd:1.8,r:1.1,mv:['slam','fan','sum'],min:['dog','bomb'],say:['패티 두 장의 힘!','양상추 표창이다!','납작해져라!'],hurt:'빵이 벗겨진다!'},
 b_taxi:{name:'빵빵 택시 로봇',k:'taxi',s:1.15,hp:820,dmg:16,spd:2.2,r:1.1,mv:['charge','rocket','rain','sum'],min:['dog','can'],say:['빵빵! 길을 비켜라!','요금은 네 별사탕이다!','전속력이다!'],hurt:'범퍼가 떨어졌다!'},
 b_peng:{name:'펭귄 대장',k:'peng',s:1.95,hp:560,dmg:14,spd:1.9,r:1.1,mv:['charge','fan','slam','sum'],min:['peng','sling'],say:['여긴 못 지나간다, 삐빅!','눈덩이 부대, 발사!','배로 밀어 주마!'],hurt:'태엽이 풀린다…'},
 b_baron:{name:'심술 남작',k:'baron',s:1.2,hp:1050,dmg:17,spd:2,r:1.1,mv:['rocket','beam','rain','slam','sum'],min:['can','bomb','peng'],say:['세상은 내 책상 위에 있다!','더 작게 줄여 주마!','내 수집품에 손대지 마!'],hurt:'내 완벽한 콧수염이!'}};
// 나라
export const LANDS=[
 {id:'kr',name:'한국',lon:127.5,lat:37,col:'#f0483c',sig:'jar',mid:'b_jar',fin:'b_jang',food:'김밥',spots:['광화문','남산 탑','첨성대'],fx:'petal',gim:'선물 상자가 많이 나와요',
  lines:['우리 동네가 모형이 되다니!','골목마다 깡통이 굴러다녀.','남산 탑이 손가락만 해졌어!','시장 떡볶이는 그대로일까?','','저기 항아리가 걸어와!','첨성대에서 별이 안 보여.','등불을 따라가 보자.','장승 목소리가 들려. 조심해!','']},
 {id:'eg',name:'이집트',lon:30,lat:26,col:'#e8a83a',sig:'mummy',mid:'b_scor',fin:'b_sph',food:'대추야자',spots:['피라미드','스핑크스','태양 신전'],fx:'sand',gim:'모래바람이 불면 앞이 흐려져요',
  lines:['모래가 신발에 다 들어갔어.','피라미드가 내 키만 해!','고양이가 붕대를 감고 있네?','모래바람이다! 눈 감아!','','스핑크스가 윙크했어!','신전 기둥 뒤를 조심해.','오아시스에서 물 한 모금!','낮잠 자는 소리가 들려.','']},
 {id:'it',name:'이탈리아',lon:13,lat:42.5,col:'#3fa08a',sig:'octo',mid:'b_pizza',fin:'b_octo',food:'피자 한 조각',spots:['물의 도시','기운 탑','둥근 경기장'],fx:'confetti',gim:'물가로 밀면 악당이 풍덩 빠져요',
  lines:['길이 전부 물이야!','악당을 물에 퐁당 빠뜨리자.','탑이 기울었어. 내가 민 거 아냐!','피자 냄새가 나는데?','','축제 가면이 멋지다!','경기장에서 함성이 들려.','물속에서 뭔가 움직였어!','문어 대왕의 무대가 가까워.','']},
 {id:'fr',name:'프랑스',lon:0,lat:47.5,col:'#6a7ae0',sig:'bag',mid:'b_crab',fin:'b_eif',food:'마카롱',spots:['에펠탑','개선문','풍차 언덕'],fx:'leaf',gim:'회전목마가 길을 가로질러 달려요',
  lines:['고소한 빵 냄새!','빵이 칼싸움을 걸어와!','회전목마가 달려온다, 비켜!','개선문에서 행진하자.','','풍차가 빙글빙글 돌아.','빵 기사는 앞을 막아. 뒤로 가!','불빛이 반짝거려. 예쁘다!','철컹철컹, 발소리가 들려.','']},
 {id:'us',name:'미국',lon:-98,lat:40,col:'#4a8ae0',sig:'dog',mid:'b_burg',fin:'b_taxi',food:'팝콘',spots:['자유의 여신상','금문교','높은 빌딩 숲'],fx:'confetti',gim:'노란 택시가 빵빵거리며 지나가요',
  lines:['횃불 든 여신님, 안녕하세요!','머스터드 밟지 마, 미끄러워!','택시가 온다! 옆으로!','빨간 다리를 건너가자.','','빌딩이 꼭 블록 같아.','핫도그가 날 보고 웃었어.','폭탄은 악당 쪽으로 밀자!','저 택시, 눈이 있는데?','']},
 {id:'po',name:'남극',lon:40,lat:-74,col:'#7a5ad0',sig:'peng',mid:'b_peng',fin:'b_baron',food:'붕어빵',spots:['남극 기지','얼음 궁전','남작의 비행선'],fx:'snow',gim:'얼음 바닥이 미끄러워요',
  lines:['으, 발 시려!','바닥이 미끌미끌해!','펭귄이 태엽으로 움직이네.','기지에 불이 켜져 있어.','','얼음 궁전이다! 반짝반짝해.','눈보라가 세지고 있어.','비행선 그림자야. 다 왔어!','남작, 이제 그만해!','']}];
const S=(w,t)=>({w,t});
export const STORY={
 intro:[S('','어느 날 저녁, 골목 놀이터. 네 친구가 윷을 던지며 놀고 있었어요.'),S('maru','윷이야! 한 번 더!'),S('b_baron','으하하! 나는 심술 남작! 세계의 멋진 곳을 모두 줄여서 내 책상에 올려놓겠다!'),S('','번쩍! 줄어들기 광선이 온 세상을 비췄어요. 나라도, 명소도, 네 친구도 장난감만 해졌어요.'),S('bora','우리… 지금 연필보다 작아진 거야?'),S('haneul','지도에 빛나는 태엽이 있어. 나라마다 하나씩, 모두 모으면 세상을 되돌릴 수 있을 거야!'),S('deokgu','그럼 가자! 배고프기 전에!'),S('maru','좋아, 골목대장 월드투어 출발!')],
 kr:{go:[S('haneul','첫 번째 태엽은 한국에 있어.'),S('maru','우리 동네는 우리가 지킨다!')],mid:[S('b_jar','누가 내 낮잠을 깨웠느냐! 버럭!'),S('deokgu','와, 김치 몇 포기나 들어갈까?'),S('b_jar','널 담가 주마!')],fin:[S('b_jang','천 년 동안 마을을 지켰는데, 남작님이 더 큰 모자를 주셨지!'),S('maru','모자 때문에 친구를 버린 거야?'),S('b_jang','시끄럽다! 이 모자가 얼마나 멋진데!')],end:[S('b_jang','흑… 모자보다 마을 아이들이 보고 싶었어.'),S('bora','그럼 다시 지켜 주면 되지! 태엽 고마워!'),S('','한국의 빛나는 태엽을 찾았어요!')]},
 eg:{go:[S('bora','모래밖에 안 보여!'),S('haneul','피라미드 안쪽에서 태엽이 빛나고 있어.')],mid:[S('b_scor','사각사각… 간식이 제 발로 왔네.'),S('bora','우리 간식 아니거든!')],fin:[S('b_sph','멈춰라. 수수께끼를 풀면 보내 주지. 아침엔 넷, 낮엔 둘, 저녁엔 셋인 것은?'),S('haneul','사람! 아기, 어른, 지팡이 짚은 할머니!'),S('b_sph','…맞혔다. 그래서 더 화난다!')],end:[S('b_sph','수수께끼를 풀어 준 건 너희가 처음이야.'),S('deokgu','다음엔 더 쉬운 걸로 내 줘.'),S('','이집트의 빛나는 태엽을 찾았어요!')]},
 it:{go:[S('maru','물에 안 빠지게 조심!'),S('bora','악당은 빠뜨려도 되지?')],mid:[S('b_pizza','어서 오세요! 오늘의 메뉴는 너희다!'),S('deokgu','피자가 말을 해… 먹어도 되나?'),S('b_pizza','안 돼!')],fin:[S('b_octo','신사 숙녀 여러분! 오늘 밤의 주인공, 바로 나!'),S('haneul','가면 뒤에 뭘 숨긴 거야?'),S('b_octo','부끄러움은… 아니, 비밀이다! 공연 시작!')],end:[S('b_octo','가면 없이도… 괜찮아 보여?'),S('bora','훨씬 멋져!'),S('','이탈리아의 빛나는 태엽을 찾았어요!')]},
 fr:{go:[S('deokgu','여기 공기는 버터 맛이야.'),S('haneul','회전목마가 이상해. 길로 달려 나와!')],mid:[S('b_crab','바삭! 내 집게는 백 겹이다!'),S('maru','그럼 백 번 때리면 되겠네!')],fin:[S('b_eif','나는 원래 사람들이 올라와 웃는 탑이었지. 남작이 날 로봇으로 만들었다!'),S('bora','그럼 우리가 되돌려 줄게!'),S('b_eif','몸이… 말을 안 듣는다. 비켜!')],end:[S('b_eif','고맙다. 이제 다시 불빛을 켤 수 있겠어.'),S('maru','제일 높은 데까지 올라가 볼래!'),S('','프랑스의 빛나는 태엽을 찾았어요!')]},
 us:{go:[S('bora','빌딩이 정말 많다!'),S('deokgu','햄버거 냄새도 정말 많다!')],mid:[S('b_burg','주문하시겠습니까? 세트 메뉴는 주먹과 발차기!'),S('deokgu','…콜라는요?'),S('b_burg','없다!')],fin:[S('b_taxi','빵빵! 세계에서 가장 빠른 택시다!'),S('haneul','남극까지 태워 줄 수 있어?'),S('b_taxi','날 이기면 생각해 보지!')],end:[S('b_taxi','졌다, 졌어. 약속대로 남극까지 공짜다!'),S('maru','다 같이 타자!'),S('','미국의 빛나는 태엽을 찾았어요!')]},
 po:{go:[S('haneul','마지막 태엽이야. 남작의 비행선도 여기 있어.'),S('bora','손 꼭 잡고 가자. 추우니까!')],mid:[S('b_peng','남작님 방해 금지! 삐빅!'),S('maru','너도 태엽 인형이구나. 우리가 쉬게 해 줄게.')],fin:[S('b_baron','어떻게 여기까지! 내 수집품이 다 망가지잖아!'),S('maru','왜 세상을 줄인 거야?'),S('b_baron','나는 아무도 여행에 데려가 주지 않았어. 그래서 세상을 내 방으로 가져온 거다!'),S('bora','…같이 가자고 하면 됐잖아.'),S('b_baron','이, 이제 와서! 덤벼라!')],end:[S('b_baron','내 콧수염이… 아니, 내가 졌다.'),S('deokgu','다음 여행엔 같이 가자. 간식은 네가 사고!'),S('b_baron','…정말? 나도 가도 돼?'),S('haneul','태엽을 다 모았어. 자, 감는다!'),S('','드르륵, 드르륵… 번쩍! 세상이 다시 커졌어요. 명소들도 제자리로 돌아갔어요.'),S('maru','골목대장 월드투어, 대성공!'),S('','그날부터 골목 놀이터의 친구는 다섯 명이 되었답니다.')]}};
export const BARK={
 maru:{atk:['얍!','받아라!','이건 어때!'],hurt:['아야!','윽, 안 아파!'],skill:['돌려치기!'],ult:['윷이야!!'],item:['좋았어!'],low:['나 좀 위험해!'],up:['다시 간다!'],win:['골목대장 승리!'],help:['태엽 감아 줄게!']},
 bora:{atk:['핑그르르!','빠르지?','하나, 둘!'],hurt:['앗!','머리 망가져!'],skill:['팽이 간다!'],ult:['팽이 한마당!'],item:['내 거!'],low:['도와줘!'],up:['쉬는 시간 끝!'],win:['또 이겼다!'],help:['일어나, 친구야!']},
 deokgu:{atk:['쿵!','묵직하지?','영차!'],hurt:['간지러워!','어이쿠!'],skill:['배치기!'],ult:['왕딱지다!'],item:['맛있겠다!'],low:['배고파서 힘없어…'],up:['한 숨 잘 잤다!'],win:['이제 밥 먹자!'],help:['내가 일으켜 줄게!']},
 haneul:{atk:['날아가라!','계산대로야.','바람 맞아라!'],hurt:['안경!','으앗!'],skill:['바람아!'],ult:['회오리 연!'],item:['쓸모 있겠어.'],low:['작전을 바꿔야 해!'],up:['다시 계산했어.'],win:['작전 성공이야.'],help:['조금만 참아!']}};
export const TIMES={morn:{name:'아침',sky:['#8fd4f5','#fff1d6'],sun:'#fff0cc',si:2.5,sp:[-7,9,7],hemi:1.15,fog:'#d8ecea'},noon:{name:'낮',sky:['#56b8ee','#d9f4ff'],sun:'#fff8e8',si:2.8,sp:[4,12,7],hemi:1.2,fog:'#cfeaf5'},eve:{name:'노을',sky:['#f58a6a','#ffdc9a'],sun:'#ffc080',si:2.8,sp:[-10,6,6],hemi:1.0,fog:'#f5c09a'},night:{name:'밤',sky:['#26306e','#7a78c8'],sun:'#b8c8ff',si:1.7,sp:[7,10,6],hemi:1.05,fog:'#5a5fa8'}};
const TM=['morn','noon','noon','eve','night','morn','noon','eve','eve','night'];
export const stageDef=(ci,n)=>{const L=LANDS[ci],sg=L.sig,boss=n===5?L.mid:n===10?L.fin:null,spot=n<=4?0:n<=7?1:2;
 const W={1:[['can','can'],['can','can',sg]],2:[['can','can','sling'],['can',sg,sg]],3:[['can','sling',sg],['bomb','bomb','can'],[sg,sg,'sling']],4:[['can','can','sling','bomb'],[sg,sg,'can'],[sg,'sling','sling','bomb']],5:[['can',sg,'sling','can']],6:[[sg,'can','can'],['bomb','bomb','bomb','sling'],[sg,sg,'sling']],7:[[sg,sg,'can'],['sling','sling','sling','can'],[sg,sg,'bomb','can']],8:[['can','can','can','can','sling'],[sg,sg,'bomb','bomb'],[sg,sg,sg,'sling']],9:[[sg,'sling','bomb','can'],[sg,sg,'can','can','bomb'],[sg,sg,sg,'sling','bomb']],10:[[sg,sg,'can','sling']]}[n];
 const waves=W.map((list,i)=>({x:9+i*12,list})); if(boss)waves.push({x:9+W.length*12,list:[],boss});
 return {ci,n,land:L,boss,spot:boss===L.fin?2:spot,time:TM[n-1],waves,len:waves.length*12+7,line:L.lines[n-1]}};
