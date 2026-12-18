/*
	The legend of Zelda: Breath of the wild v20200218
	塞尔达传说：旷野之息 v20200218
	by Marc Robledo 2017-2020
	translate by RainForest 2023
	除了提示框汉化以外，我还做了不通信息的颜色区分，现在可以用 msgnb 来修改数字颜色为蓝色，msgnm 修改文字颜色为橙色。
*/
var currentEditingItem=null;
/* Cooking presets. Four effect ingredients plus a dragon horn produce the
   effect's maximum level for 30 minutes; a dish restores 4× the ingredient's
   quarter-hearts, and the horn itself restores 3. */
var BOTW_COOK_INGREDIENTS={};
var BOTW_COOK_DISH_TYPES={
	'炒野菜（植物）':{key:'vegetable',label:'炒野菜',item:'Item_Cook_B_01'},
	'烤蘑菇串（蘑菇）':{key:'mushroom',label:'烤蘑菇串',item:'Item_Cook_A_01'},
	'炖水果（水果）':{key:'fruit',label:'炖水果',item:'Item_Cook_B_02'},
	'烤魚（鱼类）':{key:'fish',label:'烤鱼',item:'Item_Cook_B_05'},
	'药剂（昆虫）':{key:'insect',label:'药剂',item:'Item_Cook_C_17'}
};
var BOTW_FOOD_PRESETS=(function(){
	var presets=[],HORN='Item_Enemy_52',labels={4:'耐热',5:'耐寒',6:'防电',10:'攻击力',11:'防御力',12:'静音',13:'移动速度',16:'防火'},numerals=['','一','二','三'];
	function add(group,item,effect,level,id,name,health){
		presets.push({group:group,name:labels[effect]+numerals[level]+'级 · 30 分钟 · '+name+'×4 + 龙角',item:item,ingredients:[id,id,id,id,HORN],effect:effect,level:level,health:health*4+3,time:1800});
	}
	function addEffect(group,item,effect,level,list){
		for(var i=0;i<list.length;i++){
			add(group,item,effect,level,list[i][0],list[i][1],list[i][2]);
			if(!BOTW_COOK_INGREDIENTS[list[i][0]])
				BOTW_COOK_INGREDIENTS[list[i][0]]={id:list[i][0],name:list[i][1],group:group,category:BOTW_COOK_DISH_TYPES[group].key,dish:BOTW_COOK_DISH_TYPES[group],effect:effect,health:list[i][2],potency:2};
		}
	}
	function repeat(id,count){var result=[];for(var i=0;i<count;i++)result.push(id);return result;}
	function special(group,name,item,ingredients,effect,level,health,time,note){
		presets.push({group:group,name:name,item:item,ingredients:ingredients,effect:effect,level:level,health:health,time:time,note:note});
	}

	addEffect('炒野菜（植物）','Item_Cook_B_01',10,3,[['Item_PlantGet_G','大剑草',8]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',11,3,[['Item_PlantGet_H','铠甲草',8]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',13,3,[['Item_PlantGet_O','速速紫罗兰',6],['Item_PlantGet_M','速速胡萝卜',10]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',12,3,[['Item_PlantGet_J','静谧公主',11]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',4,2,[['Item_PlantGet_E','冰冷香草',6]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',5,2,[['Item_PlantGet_F','暖暖香草',6]]);
	addEffect('炒野菜（植物）','Item_Cook_B_01',6,3,[['Item_PlantGet_L','酥麻香草',6]]);

	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',10,3,[['Item_MushroomGet_L','大剑蘑菇',8]]);
	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',11,3,[['Item_MushroomGet_M','铠甲蘑菇',8]]);
	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',13,3,[['Item_MushroomGet_D','速速蘑菇',8]]);
	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',4,2,[['Item_MushroomGet_B','冰冷蘑菇',10]]);
	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',5,2,[['Item_MushroomGet_C','暖暖蘑菇',7]]);
	addEffect('烤蘑菇串（蘑菇）','Item_Cook_A_01',6,3,[['Item_MushroomGet_H','酥麻蘑菇',10]]);

	addEffect('炖水果（水果）','Item_Cook_B_02',10,3,[['Item_Fruit_H','大剑香蕉',10]]);
	addEffect('炖水果（水果）','Item_Cook_B_02',11,3,[['Item_Fruit_J','铠甲南瓜',12]]);
	addEffect('炖水果（水果）','Item_Cook_B_02',13,3,[['Item_Fruit_E','速速莲蓬',8]]);
	addEffect('炖水果（水果）','Item_Cook_B_02',4,2,[['Item_Fruit_F','冰冷蜜瓜',10]]);
	addEffect('炖水果（水果）','Item_Cook_B_02',5,2,[['Item_Fruit_I','暖暖草果',4]]);
	addEffect('炖水果（水果）','Item_Cook_B_02',6,3,[['Item_Fruit_C','酥麻水果',8]]);

	addEffect('烤魚（鱼类）','Item_Cook_B_05',10,3,[['Item_FishGet_E','大剑鲤鱼',14],['Item_FishGet_F','大剑鲷鱼',14]]);
	addEffect('烤魚（鱼类）','Item_Cook_B_05',11,3,[['Item_FishGet_G','铠甲鲷鱼',14],['Item_FishGet_H','铠甲鲤鱼',14]]);
	addEffect('烤魚（鱼类）','Item_Cook_B_05',12,3,[['Item_FishGet_M','潜行田螺',4],['Item_FishGet_X','潜行鳟鱼',8]]);
	addEffect('烤魚（鱼类）','Item_Cook_B_05',4,2,[['Item_FishGet_C','冰冷鳟鱼',10]]);
	addEffect('烤魚（鱼类）','Item_Cook_B_05',5,2,[['Item_FishGet_J','暖暖鳟鱼',10]]);
	addEffect('烤魚（鱼类）','Item_Cook_B_05',6,3,[['Item_FishGet_D','酥麻鳟鱼',10]]);

	addEffect('药剂（昆虫）','Item_Cook_C_17',10,3,[['Item_InsectGet_K','大剑螃蟹',6],['Item_InsectGet_G','大剑独角仙',8]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',11,3,[['Item_InsectGet_O','铠甲螃蟹',6],['Item_InsectGet_P','铠甲独角仙',8]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',13,3,[['Item_InsectGet_A','速速蛙',4],['Item_InsectGet_S','速速蜥蜴',4]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',12,3,[['Item_InsectGet_E','静静萤火虫',4]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',4,2,[['Item_InsectGet_N','冰冷凤蝶',4]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',5,2,[['Item_InsectGet_Q','暖暖凤蝶',4],['Item_InsectGet_T','暖暖蜻蜓',4]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',6,3,[['Item_InsectGet_I','酥麻蜻蜓',4],['Item_InsectGet_R','酥麻凤蝶',4]]);
	addEffect('药剂（昆虫）','Item_Cook_C_17',16,2,[['Item_InsectGet_AB','耐火凤蝶',4],['Item_InsectGet_X','耐火蜥蜴',4]]);

	special('生命料理','生命大萝卜×5 · 额外 25 心','Item_Cook_B_01',repeat('Item_PlantGet_C',5),2,100,100,0);
	special('生命料理','生命小萝卜×5 · 额外 15 心','Item_Cook_B_01',repeat('Item_PlantGet_B',5),2,60,60,0);
	special('生命料理','生命松露×5 · 额外 12.5 心','Item_Cook_A_01',repeat('Item_MushroomGet_F',5),2,50,50,0);
	special('生命料理','大个生命松露×5 · 额外 20 心','Item_Cook_A_01',repeat('Item_MushroomGet_N',5),2,80,80,0);
	special('生命料理','生命榴莲×5 · 额外 20 心','Item_Cook_B_02',repeat('Item_Fruit_D',5),2,80,80,0);
	special('生命料理','生命鲈鱼×5 · 额外 10 心','Item_Cook_B_05',repeat('Item_FishGet_B',5),2,40,40,0);
	special('生命料理','生命海螺×5 · 额外 10 心','Item_Cook_B_05',repeat('Item_FishGet_K',5),2,40,40,0);
	special('生命料理','生命三文鱼×5 · 额外 15 心','Item_Cook_B_05',repeat('Item_FishGet_I',5),2,60,60,0);
	special('生命料理','生命蜥蜴×5 · 额外 10 心','Item_Cook_C_17',repeat('Item_InsectGet_M',5),2,40,40,0);

	special('毅力料理','毅力胡萝卜×5 · 额外两圈','Item_Cook_B_01',repeat('Item_PlantGet_Q',5),15,10,80,0);
	special('毅力料理','毅力蘑菇×5 · 额外两圈','Item_Cook_A_01',repeat('Item_MushroomGet_O',5),15,10,60,0);
	special('毅力料理','毅力蛙×5 · 额外两圈','Item_Cook_C_17',repeat('Item_InsectGet_B',5),15,10,40,0);

	special('精力料理','精力鲈鱼×5 · 额外三圈','Item_Cook_B_05',repeat('Item_FishGet_L',5),14,3000,40,0);
	special('精力料理','精力蘑菇×5 · 额外一圈','Item_Cook_A_01',repeat('Item_MushroomGet_A',5),14,1000,40,0);

	special('附魔素材（WMC）','十连聚光 +81','Item_Cook_A_02',['Item_MushroomGet_F','Item_PlantGet_J','Item_Enemy_48','Item_Enemy_52','Item_Enemy_56'],-1,0,81,0);
	special('附魔素材（WMC）','十连散射 +105','Item_Cook_B_02',['Item_Fruit_G','Item_Enemy_48','Item_Enemy_52','Item_Enemy_56','Item_InsectGet_F'],-1,0,105,0);

	/* Complete WMC dishes; the stored recovery value is the modifier value the
	   glitch transfers.  The speed elixir keeps its natural speed/time fields and
	   a zero value, which yields a frictionless shield. */
	special('特殊附魔料理（WMC）','超强光弓 · 十连狙击 +120','Item_Cook_B_01',['Item_PlantGet_A','Item_InsectGet_F','Item_InsectGet_F','Item_Enemy_52','Item_Roast_41'],-1,0,120,0,'附魔数值 +120 · 十连狙击');
	special('特殊附魔料理（WMC）','超强光弓 · 十连散射 +120','Item_Cook_A_13',['BeeHome','Item_FishGet_I','Item_FishGet_I','Item_Enemy_48','Item_Roast_41'],-1,0,120,0,'附魔数值 +120 · 十连散射');
	special('特殊附魔料理（WMC）','盾攻防 +120 · 烤肉串','Item_Cook_B_06',['Item_Meat_11','Item_Meat_11','Item_Meat_11','Item_Meat_11','Item_InsectGet_F'],-1,0,120,0,'附魔数值 +120 · 盾攻防提升');
	special('特殊附魔料理（WMC）','无摩擦盾牌 · 速速药','Item_Cook_C_17',['Item_InsectGet_S','Item_Enemy_24','Item_Enemy_33','Item_Enemy_34','Item_Enemy_34'],13,1,0,660,'附魔数值 0 · 盾牌无摩擦');

	/* Common dishes made from the same effect ingredients without a dragon horn:
	   three ingredients reach level 3, two reach level 2; each ingredient adds
	   50 seconds to the effect. */
	function fmtTime(seconds){return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
	function common(group,item,effect,id,name,health,count){
		var level=(effect===4||effect===5||effect===16)?2:(count>=3?3:2);
		var time=count*50;
		presets.push({group:group,name:labels[effect]+numerals[level]+'级 · '+fmtTime(time)+' · '+name+'×'+count,item:item,ingredients:repeat(id,count),effect:effect,level:level,health:health*count,time:time});
	}
	var commonList=[
		['炒野菜（植物）','Item_Cook_B_01',10,'Item_PlantGet_G','大剑草',8],
		['炒野菜（植物）','Item_Cook_B_01',11,'Item_PlantGet_H','铠甲草',8],
		['炒野菜（植物）','Item_Cook_B_01',13,'Item_PlantGet_M','速速胡萝卜',10],
		['炒野菜（植物）','Item_Cook_B_01',12,'Item_PlantGet_J','静谧公主',11],
		['烤蘑菇串（蘑菇）','Item_Cook_A_01',10,'Item_MushroomGet_L','大剑蘑菇',8],
		['烤蘑菇串（蘑菇）','Item_Cook_A_01',11,'Item_MushroomGet_M','铠甲蘑菇',8],
		['烤蘑菇串（蘑菇）','Item_Cook_A_01',13,'Item_MushroomGet_D','速速蘑菇',8],
		['炖水果（水果）','Item_Cook_B_02',10,'Item_Fruit_H','大剑香蕉',10],
		['炖水果（水果）','Item_Cook_B_02',11,'Item_Fruit_J','铠甲南瓜',12],
		['炖水果（水果）','Item_Cook_B_02',13,'Item_Fruit_E','速速莲蓬',8],
		['烤魚（鱼类）','Item_Cook_B_05',10,'Item_FishGet_E','大剑鲤鱼',14],
		['烤魚（鱼类）','Item_Cook_B_05',11,'Item_FishGet_G','铠甲鲷鱼',14],
		['烤魚（鱼类）','Item_Cook_B_05',12,'Item_FishGet_X','潜行鳟鱼',8],
		['药剂（昆虫）','Item_Cook_C_17',10,'Item_InsectGet_G','大剑独角仙',8],
		['药剂（昆虫）','Item_Cook_C_17',11,'Item_InsectGet_P','铠甲独角仙',8],
		['药剂（昆虫）','Item_Cook_C_17',13,'Item_InsectGet_S','速速蜥蜴',4],
		['药剂（昆虫）','Item_Cook_C_17',12,'Item_InsectGet_E','静静萤火虫',4]
	];
	commonList.forEach(function(entry){common(entry[0],entry[1],entry[2],entry[3],entry[4],entry[5],3);common(entry[0],entry[1],entry[2],entry[3],entry[4],entry[5],2);});
	BOTW_COOK_INGREDIENTS['Item_Enemy_52']={id:'Item_Enemy_52',name:'奥尔龙的犄角碎片',group:'其他',category:'other',effect:0,health:3,potency:0};

	return presets;
})();

/* Ingredient selling prices, used to preview and write a dish's value. */
var BOTW_INGREDIENT_PRICES={
	Item_PlantGet_G:5,Item_PlantGet_H:5,Item_PlantGet_O:10,Item_PlantGet_M:10,Item_PlantGet_J:10,Item_PlantGet_E:5,Item_PlantGet_F:5,Item_PlantGet_L:5,Item_PlantGet_C:15,Item_PlantGet_B:8,Item_PlantGet_Q:30,
	Item_MushroomGet_L:5,Item_MushroomGet_M:5,Item_MushroomGet_D:5,Item_MushroomGet_B:4,Item_MushroomGet_C:4,Item_MushroomGet_H:4,Item_MushroomGet_F:6,Item_MushroomGet_N:8,Item_MushroomGet_O:6,Item_MushroomGet_A:5,
	Item_Fruit_H:5,Item_Fruit_J:8,Item_Fruit_E:5,Item_Fruit_F:4,Item_Fruit_I:4,Item_Fruit_C:4,Item_Fruit_D:8,Item_Fruit_G:4,
	Item_FishGet_E:10,Item_FishGet_F:10,Item_FishGet_G:10,Item_FishGet_H:10,Item_FishGet_M:5,Item_FishGet_X:6,Item_FishGet_C:6,Item_FishGet_J:6,Item_FishGet_D:6,Item_FishGet_B:5,Item_FishGet_K:5,Item_FishGet_I:8,Item_FishGet_L:18,Item_FishGet_A:3,
	Item_InsectGet_K:3,Item_InsectGet_G:3,Item_InsectGet_O:3,Item_InsectGet_P:3,Item_InsectGet_A:2,Item_InsectGet_S:2,Item_InsectGet_E:2,Item_InsectGet_N:2,Item_InsectGet_Q:2,Item_InsectGet_T:2,Item_InsectGet_I:2,Item_InsectGet_R:2,Item_InsectGet_AB:2,Item_InsectGet_X:2,Item_InsectGet_B:2,Item_InsectGet_M:2,Item_InsectGet_F:8,
	BeeHome:5,Item_Enemy_00:3,Item_Enemy_24:3,Item_Enemy_33:3,Item_Enemy_34:5,Item_Enemy_48:1,Item_Enemy_52:1,Item_Enemy_56:1,
	Item_PlantGet_A:3,Item_Roast_41:10,Item_Meat_11:10
};

SavegameEditor={
	Name:'The legend of Zelda: Breath of the wild',
	Filename:'game_data.sav',
	Version:20200218,

	/* Constants */
	/* 常量 */
	Constants:{
		MAX_ITEMS:420,
		STRING_SIZE:0x20,
		STRING64_SIZE:0x80,
		DELETABLE_CATEGORIES:['weapons','bows','shields','clothes','materials','food','other'],
		COPYABLE_CATEGORIES:['weapons','bows','shields','food'],
		ARROW_IDS:['NormalArrow','FireArrow','IceArrow','ElectricArrow','BombArrow_A','AncientArrow'],
		POUCH_LIMITS:{weapons:{min:8,max:20,offset:'POUCH_WEAPONS',label:'武器'},bows:{min:5,max:13,offset:'POUCH_BOWS',label:'弓'},shields:{min:4,max:20,offset:'POUCH_SHIELDS',label:'盾牌'}},
		RUNES:{magnet:'RUNE_MAGNET',bomb:'RUNE_BOMB',bombPlus:'RUNE_BOMB_PLUS',ice:'RUNE_ICE',stasis:'RUNE_STASIS',stasisPlus:'RUNE_STASIS_PLUS',camera:'RUNE_CAMERA'},
		/* Champion ability cooldown timers, stored as remaining seconds per area.
		   Hashes come from zelda-botw.hashes.csv; write both so the ability is
		   ready in the field and inside Hyrule Castle. */
		CHAMPION_COOLDOWNS:[
			{id:'number-cooldown-water',field:0x2c5d8d95,castle:0xa0b0eaed},
			{id:'number-cooldown-electric',field:0x3738e32c,castle:0x121684ab},
			{id:'number-cooldown-fire',field:0x40840821,castle:0x6cd044fd},
			{id:'number-cooldown-wind',field:0x7ef82330,castle:0x65e1824}
		],
		HERO_SOUL_FLAGS:{Zora:[224516052,4148013371],Rito:[2109344008,2280028135],Goron:[4282952309,3473344994],Gerudo:[2389805264,3760898452]},

		//缺少版本：1.1.1、1.1.2 和 1.4.1
		VERSION:				['v1.0', 'v1.1', 'v1.2', 'v1.3', 'v1.3.1', 'Kiosk', 'v1.3.3','v1.3.4', 'v1.4',  'v1.5',  'v1.5*',  'v1.6',  'v1.6*', 'v1.6**','v1.6***', 'v1.9.0'],
		FILESIZE:				[896976, 897160, 897112, 907824, 907824,  916576,  1020648, 1020648,   1027208, 1027208, 1027248, 1027216, 1027216, 1027216, 1027216, 1027248],
		HEADER:					[0x24e2, 0x24ee, 0x2588, 0x29c0, 0x2a46,  0x2f8e,  0x3ef8,  0x3ef9,    0x471a,  0x471b, 0x471b,  0x471e, 0x0f423d, 0x0f423e,0x0f423f, 0x4730],

		ICON_TYPES:{SWORD: 27, BOW:28, SHIELD:29, POT:30, STAR:31, CHEST:32,SKULL:33,LEAF:34,TOWER:35}
	},

	/* 哈希 */
	Hashes:[
		0x02df9aee, 'TRIAL_ACTIVE3',
		0x0bee9e46, 'MAP',
		0x0cbf052a, 'FLAGS_BOW',
		0x191bccf9, 'RUNE_BOMB',
		0x19f682c4, 'TRIAL_MIDDLE',
		0x1e3fd294, 'FLAGSV_BOW',
		0x22a510d1, 'COOK_MATERIAL2',
		0x23149bf8, 'RUPEES',
		0x272b9884, 'HORSE_POS_FOR_MAP',
		0x2906f327, 'MAX_HEARTS',
		0x2a41a91d, 'TRIAL_SENIOR',
		0x2fc0d2ab, 'POUCH_SHIELDS',
		0x330948f3, 'FIRST_TOUCHDOWN', /* FirstTouchdown */
		0x333aa6e5, 'HORSE_SADDLES',
		0x391c82a9, 'TRIAL_ACTIVATED',
		0x3adff047, 'MAX_STAMINA',
		0x441b7231, 'DEFEATED_MOLDUGA_COUNTER',
		0x54679940, 'DEFEATED_HINOX_COUNTER',
		0x55a22047, 'COOK_MATERIAL3',
		0x57ee221d, 'FLAGS_WEAPON',
		0x58af5eac, 'STAMINA_CURRENT',
		0x5992b256, 'RUNE_ICE',
		0x5f283289, 'ITEMS',
		0x604c3bae, 'RUNE_BOMB_PLUS',
		0x6150c6be, 'HORSE_REINS',
		0x698266be, 'DEFEATED_TALUS_COUNTER',
		0x69f17e8a, 'FLAGSV_SHIELD',
		0x6a09fc59, 'ITEMS_QUANTITY',
		0x6e786dcc, 'TRIAL_JUNIOR',
		0x73c29681, 'PLAYTIME',
		0x7504085d, 'RUNE_STASIS',
		0x75d8aa78, 'TRIAL_ACTIVE2',
		0x795e7bbc, 'RUNE_MAGNET',
		0x7b248982, 'MASTER_SWORD_POWER',
		0x7b74e117, 'HORSE_NAMES',
		0x824892be, 'ITEMS_EQUIPPED',
		0x88929993, 'COOK_EFFECT1',
		0x8a94e07a, 'KOROK_SEED_COUNTER',
		0x8c270c56, 'POUCH_WEAPONS',
		0x8fcffc54, 'MASTER_SWORD_FULL',
		0x9383490e, 'MapApp_MapIconNo',
		0x97f925c3, 'RELIC_GERUDO',
		0x982ba201, 'HORSE_POSITION',
		0x9c6cfd3f, 'HORSE_MANES',
		0x9ca3d1c1, 'RUNE_STASIS_PLUS',
		0xa40ba103, 'PLAYER_POSITION',
		0xa6d926bc, 'FLAGSV_WEAPON',
		0xbbac416b, 'COOK_MATERIAL1',
		0xbd6394d6, 'TRIAL_ACTIVE',
		0xbe9bc993, 'CURRENT_HEARTS',
		0xbf19f40c, 'HORSE_ACTIVE_INDEX',
		0xc247b696, 'HORSE_TYPES',
		0xc5238d2b, 'FLAGS_SHIELD',
		0xc9328299, 'MOTORCYCLE', /* IsGet_Obj_Motorcycle */
		0xcbc6b5e4, 'COOK_MATERIAL4',
		0xccab71fd, 'COOK_MATERIAL0',
		0xce7afed3, 'MONS',
		0xd6b483cc, 'TRIAL_FINISH',
		0xd913b769, 'MAPTYPE',
		0xda60b8cd, 'COOK_HEALTH_TIME', /* StaminaRecover: health and duration */
		0xe1a0ca54, 'HORSE_BONDS', /* max=0x3f80 */
		0xe7ce4453, 'POUCH_BOWS',
		0xea9def3f, 'MapApp_MapIconPos',
		0xf1cf4807, 'RELIC_GORON',
		0xf7dd3e03, 'RUNE_CAMERA',
		0xf9a0275c, 'HORSE_POS',
		0xfda0cde4, 'RELIC_RITO',
		0xff95a905, 'COOK_EFFECT0'
	],

	/* Document utils */
	/* 文档实用程序 */

	_getRowFromItemNumber: function(itemNumber){
		var nameSpan, spanContainer, row;
		nameSpan = document.getElementById("item-name"+itemNumber);
		if(nameSpan.parentElement){
			spanContainer = nameSpan.parentElement;
			if(spanContainer.parentElement){
				row = spanContainer.parentElement;
			}
		}
		return row;
	},
	_getItemNumberFromRow: function(rowElement){
		var rawItemNumber = rowElement
			.children[1] // Name column 名称列
			.children[1] // span with the item number 跨度与项目编号
			.innerHTML;
		return rawItemNumber.match(/#([0-9]*)/)[1];
	},
	/* Row handlers must read the index from the row itself: deleting an item shifts every row below it. */
	_itemIndexFromElement: function(element, fallback){
		var row = element && element.closest ? element.closest('.row-items[data-item-index]') : null;
		return row ? Number(row.dataset.itemIndex) : Number(fallback);
	},
	_getItemNameFromDoc: function(itemNumber){
		var element = document.getElementById("item-name"+itemNumber);
		if(element && element.innerText){
			return element.innerText;
		}
		return null;
	},
	_setItemNameInDoc: function(itemNumber, itemName){
		var element = document.getElementById("item-name"+itemNumber);
		if(element){
			element.innerText = itemName;
		}
	},
	_getItemModifierFromDoc: function(itemNumber, itemCategory){
		var element = document.getElementById("select-modifier-"+itemCategory+"-"+itemNumber);
		if(element && element.value){
			return element.value;
		}
		return null;
	},
	_setItemModifierInDoc: function(itemNumber, itemCategory, itemModifier){
		var element = document.getElementById("select-modifier-"+itemCategory+"-"+itemNumber);
		if(element && element.value){
			element.value = itemModifier;
			return;
		}
	},
	_getItemModifierValueFromDoc: function(itemNumber, itemCategory){
		var element = document.getElementById("number-modifier-"+itemCategory+"-value-"+itemNumber);
		if(element && element.value){
			return element.value;
		}
		return null;
	},
	_setItemModifierValueInDoc: function(itemNumber, itemCategory, itemModifierValue){
		var element = document.getElementById("number-modifier-"+itemCategory+"-value-"+itemNumber);
		if(element && element.value){
			element.value = itemModifierValue;
			return;
		}
	},
	_getItemDurabilityFromDoc: function(itemNumber){
		var element = document.getElementById("number-item"+itemNumber);
		if(element && element.value){
			return element.value;
		}
		return null;
	},
	_setItemDurabilityInDoc: function(itemNumber, itemDurability){
		var element = document.getElementById("number-item"+itemNumber);
		if(element && element.value){
			element.value = itemDurability;
			return;
		}
	},

	/* private functions */
	/* 私有函数 */
	_toHexInt:function(i){var s=i.toString(16);while(s.length<8)s='0'+s;return '0x'+s},
	_writeBoolean:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeU32(offset+8*arrayIndex,val?1:0);else tempFile.writeU32(offset,val?1:0)},
	_writeValue:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeU32(offset+8*arrayIndex,val);else tempFile.writeU32(offset,val)},
	_writeFloat32:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeF32(offset+8*arrayIndex,val);else tempFile.writeF32(offset,val)},
	_staminaBitsToValue:function(bits){
		var file=new MarcFile(4);
		file.littleEndian=tempFile.littleEndian;
		file.writeU32(0,Number(bits)>>>0);
		return file.readF32(0);
	},
	_writeString:function(offset,str,len){
		len=len || 8;
		for(var i=0; i<len; i++){
			tempFile.writeBytes(offset,[0,0,0,0]);
			var fourBytes=str.substr(i*4, 4);
			for(j=0; j<fourBytes.length; j++){
				tempFile.writeU8(offset+j, fourBytes.charCodeAt(j));
			}
			offset+=8;
		}
	},
	_writeString64:function(offset,str,arrayIndex){if(typeof arrayIndex==='number')offset+=this.Constants.STRING64_SIZE*arrayIndex;this._writeString(offset,str, 16);},
	_writeString256:function(offset,str){this._writeString(offset,str, 64);},

	_searchHash:function(hash){
		for(var i=0x0c; i<tempFile.fileSize; i+=8)
			if(hash===tempFile.readU32(i))
				return i;
		return false;
	},
	_readFromHash:function(hash){
		var offset=this._searchHash(hash);
		if(typeof offset === 'number')
			return tempFile.readU32(offset+4);
		return false;
	},
	_hashOffsetMap:function(){
		var map={};
		for(var i=0x0c; i+8<=tempFile.fileSize; i+=8){
			var hash=tempFile.readU32(i);
			if(typeof map[hash]!=='number')map[hash]=i+4;
		}
		return map;
	},
	// 每个挑战的三个状态必须成组写入，避免缺少完成标记时只激活任务。
	// 回忆和照片各自独立，允许本篇存档缺少 DLC 记录。
	_unlockRecords:function(names,groupSize,offsets){
		var present=0,changed=0;
		for(var i=0;i<names.length;i+=groupSize){
			var group=names.slice(i,i+groupSize).map(function(name){return offsets[BOTW_QUESTS.hash(name)];});
			if(group.length!==groupSize || group.some(function(offset){return typeof offset!=='number';}))continue;
			present++;
			// 已完成的记录不重复写入，按任务统计本次变更。
			var updated=false;
			group.forEach(function(offset){
				if(tempFile.readU32(offset)!==1){
					tempFile.writeU32(offset,1);
					updated=true;
				}
			});
			if(updated)changed++;
		}
		return {present:present,missing:names.length/groupSize-present,changed:changed};
	},
	_writeValueAtHash:function(hash,val){
		var offset=this._searchHash(hash);
		if(typeof offset==='number')
			this._writeValue(offset+4,val);
	},

	_getOffsets:function(){
		this.Offsets={};
		this.Headers={};
		var startSearchOffset=0x0c;
		for(var i=0; i<this.Hashes.length; i+=2){
			for(var j=startSearchOffset; j<tempFile.fileSize; j+=8){
				if(this.Hashes[i]===tempFile.readU32(j)){
					this.Offsets[this.Hashes[i+1]]=j+4;
					this.Headers[this.Hashes[i+1]]=this.Hashes[i];
					startSearchOffset=j+8;
					break;
				}
			}
			/*if(typeof this.Offsets[this.Hashes[i+1]] === 'undefined'){
				console.log(this.Hashes[i+1]+' not found');
			}*/
		}
	},

	_getItemTranslation:function(itemId){
		for(var i=0; i<BOTW_Data.Translations.length; i++)
			if(BOTW_Data.Translations[i].items[itemId])
				return BOTW_Data.Translations[i].items[itemId];
		return '<span style="color:red">'+itemId+'</span>'
	},
	_getItemCategory:function(itemId){
		/* Equipment IDs remain classifiable even when a translation is missing. */
		if(/^Weapon_(Sword|Lsword|Spear)_/.test(itemId))
			return 'weapons';
		if(/^Weapon_Bow_/.test(itemId))
			return 'bows';
		if(/^Weapon_Shield_/.test(itemId))
			return 'shields';
		for(var i=0; i<BOTW_Data.Translations.length; i++)
			if(BOTW_Data.Translations[i].items[itemId])
				return BOTW_Data.Translations[i].id;
		return 'other'
	},

	_readString:function(offset, len){
		len=len || 8;
		var txt='';
		for(var j=0; j<len; j++){
			txt+=tempFile.readString(offset,4);
			offset+=8;
		}
		return txt
	},
	_readString64:function(offset,arrayIndex){
		if(typeof arrayIndex==='number')
			offset+=this.Constants.STRING64_SIZE*arrayIndex;
		return this._readString(offset, 16);
	},
	_readString256:function(offset,){
		return this._readString(offset, 64);
	},

	_loadItemName:function(i){
		return this._readString64(this.Offsets.ITEMS+i*0x80);
	},
	_writeItemName:function(i,newItemNameId){
		this._writeString64(this.Offsets.ITEMS, newItemNameId, i);
	},
	_getItemMaximumQuantity:function(itemId){
		var cat=this._getItemCategory(itemId);
		if(this.Constants.ARROW_IDS.indexOf(itemId)>=0){
			return 0xffffffff;
		}else if(cat==='materials' || cat==='food'){
			return 999;
		}else if(cat==='weapons' || cat==='bows' || cat==='shields'){
			return 0xffffffff;
		}else if(itemId==='Obj_DungeonClearSeal' || itemId==='Obj_KorokNuts'){
			return 999;
		}else{
			return 0xffffffff;
		}
	},
	_getItemQuantityOffset:function(i){
		return this.Offsets.ITEMS_QUANTITY+i*0x08;
	},
	_configureItemValueInput:function(field,itemId,rawValue){
		delete field.dataset.durabilityUnit;
		field.minValue=0;
		field.maxValue=this._getItemMaximumQuantity(itemId);
		field.value=String(rawValue);
		field.inputMode='numeric';
		if(this._isEquipment(itemId))
			field.title='装备耐久：输入多少就原样写入存档，不做缩放。';
		else
			field.removeAttribute('title');
	},
	_getItemRawValueFromDoc:function(i,itemId){
		return getValue('item'+i);
	},
	_getItemRow:function(i){
		return getField('number-item'+i).parentElement.parentElement
	},
	_isEquipment:function(itemId){
		return /^Weapon_(Sword|Lsword|Spear|Bow|Shield)_/.test(itemId);
	},
	_getMasterSwordLevel:function(){
		var field=document.getElementById('select-master-sword-level');
		if(field && !field.disabled && ['30','40','50','60'].indexOf(field.value)>=0)
			return Number(field.value);
		if(typeof this.Offsets.MASTER_SWORD_FULL==='number' && tempFile.readU32(this.Offsets.MASTER_SWORD_FULL))
			return 60;
		if(typeof this.Offsets.MASTER_SWORD_POWER==='number')
			return 30+tempFile.readU32(this.Offsets.MASTER_SWORD_POWER);
		return 30;
	},
	_getEquipmentPower:function(itemId){
		var stats=(typeof BOTW_EQUIPMENT_STATS!=='undefined' && BOTW_EQUIPMENT_STATS[itemId]) || null;
		if(!stats)
			return null;
		var category=this._getItemCategory(itemId);
		var shield=category==='shields';
		var base=shield?(stats.guard|0):(stats.power|0);
		if(itemId==='Weapon_Sword_070')
			base=this._getMasterSwordLevel();
		var bonus=0;
		return {label:shield?'防御':'攻击',base:base,bonus:bonus,shield:shield,category:category};
	},
	_updateItemPower:function(i,itemRow){
		if(typeof BOTW_EQUIPMENT_STATS==='undefined')
			return;
		var r=itemRow || this._getRowFromItemNumber(i);
		if(!r || !r.children[1])
			return;
		var itemId=this._loadItemName(i);
		var power=this._getEquipmentPower(itemId);
		var badge=r.querySelector('.item-power');
		if(!power){
			if(badge)badge.remove();
			return;
		}
		var category=power.category;
		var modifierField=document.getElementById('select-modifier-'+category+'-'+i);
		var valueField=document.getElementById('number-modifier-'+category+'-value-'+i);
		var mask=power.shield?0x100:(category==='bows'?0x21:0x1);
		var modifier=modifierField?Number(modifierField.value)>>>0:0;
		var amount=valueField?Number(valueField.value)|0:0;
		var bonus=(modifier&mask)?amount:0;
		power.bonus=bonus;
		if(!badge){
			badge=document.createElement('span');
			badge.className='item-power';
			r.children[1].appendChild(badge);
		}
		badge.textContent=power.label+' '+(power.base+bonus);
		badge.title=(power.shield?'基础防御 ':'基础攻击 ')+power.base+(bonus?' + 修饰 '+bonus:'')+' = '+(power.base+bonus);
	},
	_isArrow:function(itemId){return this.Constants.ARROW_IDS.indexOf(itemId)>=0;},
	_isLightBow:function(itemId){return itemId==='Weapon_Bow_071' || itemId==='Weapon_Bow_072';},
	_equipGroup:function(itemId){
		var category=this._getItemCategory(itemId);
		if(category==='weapons')return 'weapons';
		if(category==='shields')return 'shields';
		if(category==='bows')return this._isArrow(itemId)?'arrows':'bows';
		if(category==='clothes'){
			var part=/_(Head|Upper|Lower)$/.exec(itemId);
			return part?'clothes-'+part[1].toLowerCase():null;
		}
		return null;
	},
	_hasNormalBowEquipped:function(){
		var offset=this.Offsets.ITEMS_EQUIPPED;
		if(typeof offset!=='number')return false;
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);
			if(!id)break;
			if(this._getItemCategory(id)!=='bows' || this._isArrow(id))continue;
			if(tempFile.readU32(offset+i*8)!==0)return !this._isLightBow(id);
		}
		return false;
	},
	_clearEquippedArrows:function(){
		var offset=this.Offsets.ITEMS_EQUIPPED;
		if(typeof offset!=='number')return;
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);
			if(!id)break;
			if(this._isArrow(id))tempFile.writeU32(offset+i*8,0);
		}
	},
	_updateItemEquip:function(i,itemRow){
		var r=itemRow || this._getRowFromItemNumber(i);
		if(!r || !r.children[0])return;
		var id=this._loadItemName(i),group=this._equipGroup(id),cell=r.children[0];
		var input=cell.querySelector('.item-equip');
		if(!group){
			if(input)input.remove();
			r.classList.remove('item-equipped');
			return;
		}
		if(!input){
			input=document.createElement('input');
			input.type='checkbox';
			input.className='item-equip';
			input.addEventListener('change',function(){SavegameEditor._changeEquip(Number(this.dataset.itemIndex),this.checked);});
		}
		input.id='equip-item-'+i;
		input.dataset.itemIndex=String(i);
		var label=group==='arrows'?'装备箭矢':(group.indexOf('clothes-')===0?'穿戴':'装备');
		input.title=label;
		input.setAttribute('aria-label',label);
		var disabled=group==='arrows' && !this._hasNormalBowEquipped();
		var equipped=!disabled && typeof this.Offsets.ITEMS_EQUIPPED==='number' && tempFile.readU32(this.Offsets.ITEMS_EQUIPPED+i*8)!==0;
		input.disabled=disabled;
		input.checked=equipped;
		if(cell.firstChild!==input)cell.insertBefore(input,cell.firstChild);
		r.classList.toggle('item-equipped',equipped);
	},
	_hasMasterSword:function(){
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);
			if(!id)break;
			if(id==='Weapon_Sword_070')return true;
		}
		return false;
	},
	_updateMasterSwordOption:function(){
		if(!this.selectItem)return;
		var option=this.selectItem.querySelector('option[value="Weapon_Sword_070"]');
		if(option)option.disabled=this._hasMasterSword();
	},
	_placeMasterSwordLevel:function(){
		var setting=document.getElementById('master-sword-setting');
		var select=this.masterSwordSelect || document.getElementById('select-master-sword-level');
		var preview=this.masterSwordPreview || document.getElementById('master-sword-preview');
		if(!setting || !select)return;
		var masterRow=null,rows=document.querySelectorAll('.row-items[data-item-index]');
		for(var i=0;i<rows.length;i++){
			if(this._loadItemName(Number(rows[i].dataset.itemIndex))==='Weapon_Sword_070'){masterRow=rows[i];break;}
		}
		if(masterRow){
			var cell=masterRow.children[1],holder=cell.querySelector('.master-sword-level');
			if(!holder){holder=document.createElement('span');holder.className='master-sword-level';cell.appendChild(holder);}
			if(select.parentElement!==holder)holder.appendChild(select);
			if(preview && preview.parentElement!==holder){preview.hidden=true;holder.appendChild(preview);}
		}else{
			if(select.parentElement!==setting)setting.appendChild(select);
			if(preview && preview.parentElement!==setting)setting.appendChild(preview);
		}
	},
	_refreshEquipControls:function(){
		var self=this;
		document.querySelectorAll('.row-items[data-item-index]').forEach(function(row){
			self._updateItemEquip(Number(row.dataset.itemIndex),row);
		});
	},
	_changeEquip:function(i,checked){
		i=Number(i);
		var id=this._loadItemName(i),group=this._equipGroup(id),offset=this.Offsets.ITEMS_EQUIPPED;
		if(!group || typeof offset!=='number')return;
		if(checked){
			for(var j=0;j<this.Constants.MAX_ITEMS;j++){
				var other=this._loadItemName(j);
				if(!other)break;
				if(j!==i && this._equipGroup(other)===group)tempFile.writeU32(offset+j*8,0);
			}
			tempFile.writeU32(offset+i*8,1);
			if(group==='bows' && this._isLightBow(id))this._clearEquippedArrows();
		}else{
			tempFile.writeU32(offset+i*8,0);
			if(group==='bows')this._clearEquippedArrows();
		}
		this._refreshEquipControls();
	},
	_updateEquipmentPowers:function(){
		var rows=document.querySelectorAll('.row-items[data-item-index]');
		for(var i=0;i<rows.length;i++)
			this._updateItemPower(Number(rows[i].dataset.itemIndex),rows[i]);
	},
	_getItemModifierIndex:function(itemNumber, category){
		var index=0;
		for(var i=0; i<itemNumber; i++){
			var itemId=this._loadItemName(i);
			if(this._isEquipment(itemId) && this._getItemCategory(itemId)===category)
				index++;
		}
		return index;
	},
	_getModifierCapacity:function(category){
		return this._getArrayRecordCount(this._getModifierOffset1(category));
	},
	_loadRunes:function(){
		var self=this;
		Object.keys(this.Constants.RUNES).forEach(function(rune){
			var field=document.getElementById('rune-'+rune);
			var offset=self.Offsets[self.Constants.RUNES[rune]];
			field.disabled=typeof offset!=='number';
			field.checked=!field.disabled && tempFile.readU32(offset)!==0;
			field.dataset.dirty='0';
		});
		[['bomb','bombPlus'],['stasis','stasisPlus']].forEach(function(pair){
			if(document.getElementById('rune-'+pair[0]).disabled)document.getElementById('rune-'+pair[1]).disabled=true;
		});
		updateAllRunesButton();
	},
	_changeRune:function(rune){
		var field=document.getElementById('rune-'+rune);
		field.dataset.dirty='1';
		var bases={bombPlus:'bomb',stasisPlus:'stasis'};
		var upgrades={bomb:'bombPlus',stasis:'stasisPlus'};
		var other=bases[rune] && field.checked ? document.getElementById('rune-'+bases[rune]) :
			upgrades[rune] && !field.checked ? document.getElementById('rune-'+upgrades[rune]) : null;
		if(other && !other.disabled && other.checked!==field.checked){other.checked=field.checked;other.dataset.dirty='1';}
		updateAllRunesButton();
	},
	_saveRunes:function(){
		var self=this;
		Object.keys(this.Constants.RUNES).forEach(function(rune){
			var field=document.getElementById('rune-'+rune);
			if(field.disabled)return;
			if(field.dataset.dirty==='1'){
				tempFile.writeU32(self.Offsets[self.Constants.RUNES[rune]],field.checked?1:0);
				field.dataset.dirty='0';
			}
		});
		/* Keep the menu markers in sync even when the runes were already enabled
		   in an older save, so a plain save repairs the locked menu state too. */
		if(this._anyRuneEnabled()){
			this.unlockRuneShortcut();
		}else{
			/* No rune enabled: make sure the slate is not left equipped. A stale
			   PlayerEquipItemType (for example 4 from pressing up/L in game)
			   would otherwise open an empty rune wheel. */
			var equipOffset=this._hashOffsetMap()[0xa439d800];
			if(typeof equipOffset==='number' && tempFile.readU32(equipOffset)!==0xffffffff)
				tempFile.writeU32(equipOffset,0xffffffff);
		}
	},
	_anyRuneEnabled:function(){
		var keys=Object.keys(this.Constants.RUNES);
		for(var i=0;i<keys.length;i++){
			var field=document.getElementById('rune-'+keys[i]);
			if(field && !field.disabled && field.checked)return true;
		}
		var motorcycle=document.getElementById('checkbox-motorcycle');
		return !!motorcycle && !motorcycle.disabled && motorcycle.checked;
	},
	unlockRuneShortcut:function(){
		/* On a fresh save the up-button rune menu stays locked until the first
		   shrine terminal downloads a rune. Comparing two otherwise identical
		   saves (before/after the first rune) shows the tutorial markers below
		   are what the game records at that moment:
		     IsPlayed_Demo042_0/1        slate menu first open/close demo
		     Guide_ShortCutItem          up-button shortcut guide
		     FirstTips                   opening tips
		     Open_FirstDungeon           first shrine intro
		     First_CDungeon              first shrine visit
		     First_CDungeon_Riddle       first shrine terminal (rune download)
		     IsPlayed_Demo003_0          Sheikah Slate download demo
		     Guide_ItemUse               rune-use guide
		     CDungeon_DgnObj_..._DownloadTerminal_A_01_2308174590
		                                 first shrine terminal (rune downloaded)
		   Marking them played makes the menu usable without entering a shrine.
		   The terminal flag alone is still not enough: a save with all nine
		   tutorial markers and the terminal flag but with no item equipped
		   (PlayerEquipItemType = 0xffffffff) keeps the rune menu and L button
		   locked. The working save right after the first rune has
		   PlayerEquipItemType = 2 (Sheikah Slate/rune equipped), so the editor
		   writes that value whenever at least one rune ability is enabled. With
		   every rune disabled the equip state is left untouched, otherwise the
		   wheel would show a blank slot.
		   None of them completes a shrine or advances tower/quest progress. */
		var hashes=[0x03b2d6c7,0x74b5e651,0x6d3c038f,0x9b6c1cfb,0x1f2ca100,
			0xd667a996,0x08b9060c,0x8d122ba7,0x9007f584,0x943da9b1];
		var offsets=this._hashOffsetMap();
		var result={present:0,changed:0};
		for(var i=0;i<hashes.length;i++){
			var offset=offsets[hashes[i]];
			if(typeof offset!=='number')continue;
			result.present++;
			if(tempFile.readU32(offset)!==1){
				tempFile.writeU32(offset,1);
				result.changed++;
			}
		}
		var equipOffset=offsets[0xa439d800];
		if(typeof equipOffset==='number' && tempFile.readU32(equipOffset)===0xffffffff){
			tempFile.writeU32(equipOffset,2);
			result.changed++;
		}
		return result;
	},
	_locationData:function(kind){
		var towers=kind==='towers';
		return {
			kind:kind,
			label:towers?'高塔':'神庙',
			prefix:towers?'tower':'shrine',
			list:'location-list-'+kind,
			filter:'location-filter-'+kind,
			count:'location-count-'+kind,
			hashes:BOTW_Data.LOCATION_GROUPS[kind]||[],
			open:towers?BOTW_Data.MAP_TOWER_OPEN:BOTW_Data.SHRINE_OPEN,
			names:towers?BOTW_Data.TOWER_NAMES:BOTW_Data.SHRINE_NAMES,
			numbers:towers?null:BOTW_Data.SHRINE_NUMBERS,
			trials:towers?null:BOTW_Data.SHRINE_TRIALS,
			regions:towers?null:BOTW_Data.SHRINE_REGIONS
		};
	},
	_locationRowName:function(data,index){
		return data.names[index] || data.label+' '+(index+1);
	},
	_locationRowText:function(data,index){
		var parts=[data.names[index]||''];
		if(data.numbers)parts.push(String(data.numbers[index]).padStart(3,'0'));
		if(data.trials && data.trials[index])parts.push(data.trials[index]);
		return parts.join(' ').toLowerCase();
	},
	_buildShrineGroups:function(data,host){
		var groups={},order=[];
		for(var i=0;i<data.hashes.length;i++){
			var region=data.regions[i] || '其他';
			if(!groups[region]){
				var group=document.createElement('div');
				group.className='location-group';
				group.dataset.region=region;
				var title=document.createElement('h4');
				title.className='location-group-title';
				title.textContent=region;
				var rows=document.createElement('div');
				rows.className='location-group-rows';
				group.append(title,rows);
				groups[region]=group;
				order.push(region);
			}
			groups[region].lastChild.appendChild(this._createLocationRow(data,i));
		}
		var sorted=(BOTW_Data.SHRINE_REGION_ORDER||[]).filter(function(region){return !!groups[region];});
		order.forEach(function(region){if(sorted.indexOf(region)<0)sorted.push(region);});
		for(var j=0;j<sorted.length;j++)host.appendChild(groups[sorted[j]]);
	},
	_createLocationRow:function(data,index){
		var self=this;
		var row=document.createElement('div');
		row.className='location-row';
		row.id=data.prefix+'-row-'+index;
		var icon=document.createElement('span');
		icon.className='location-icon '+data.kind;
		icon.setAttribute('aria-hidden','true');
		var name=document.createElement('span');
		name.className='location-name';
		name.textContent=this._locationRowName(data,index);
		var wrap=document.createElement('span');
		wrap.className='location-name-wrap';
		wrap.appendChild(name);
		if(data.numbers){
			var meta=document.createElement('span');
			meta.className='location-meta';
			var parts=[];
			if(data.trials[index])parts.push(data.trials[index]);
			parts.push('编号 '+String(data.numbers[index]).padStart(3,'0'));
			meta.textContent=parts.join(' · ');
			wrap.appendChild(meta);
		}
		var toggles=document.createElement('span');
		toggles.className='location-toggles';
		[['visit','访问'],['open',data.kind==='towers'?'地图':'传送点']].forEach(function(pair){
			var label=document.createElement('label');
			label.className='location-toggle';
			var input=document.createElement('input');
			input.type='checkbox';
			input.id=data.prefix+'-'+pair[0]+'-'+index;
			input.addEventListener('change',function(){self._locationChanged(data.kind,index,pair[0]);});
			var track=document.createElement('span');
			track.className='location-toggle-track';
			track.setAttribute('aria-hidden','true');
			var text=document.createElement('span');
			text.className='location-toggle-text';
			text.textContent=pair[1];
			label.append(input,track,text);
			toggles.appendChild(label);
		});
		var pin=document.createElement('button');
		pin.type='button';
		pin.className='location-pin';
		pin.textContent='图钉';
		pin.setAttribute('aria-label','将'+name.textContent+'添加到地图图钉');
		pin.addEventListener('click',function(){pinLocation(data.kind,index);});
		toggles.appendChild(pin);
		row.append(icon,wrap,toggles);
		return row;
	},
	_loadLocationRows:function(kind){
		var data=this._locationData(kind),host=document.getElementById(data.list);
		if(!host)return;
		if(host.dataset.kind!==kind || host.querySelectorAll('.location-row').length!==data.hashes.length){
			host.replaceChildren();
			host.dataset.kind=kind;
			if(kind==='shrines')this._buildShrineGroups(data,host);
			else for(var i=0;i<data.hashes.length;i++)host.appendChild(this._createLocationRow(data,i));
		}
		var offsets=this._hashOffsetMap();
		for(var j=0;j<data.hashes.length;j++){
			var fields=[['visit',data.hashes[j]],['open',data.open[j]]];
			for(var k=0;k<fields.length;k++){
				var field=document.getElementById(data.prefix+'-'+fields[k][0]+'-'+j);
				var offset=offsets[fields[k][1]];
				field.disabled=typeof offset!=='number';
				field.checked=!field.disabled && tempFile.readU32(offset)!==0;
				field.dataset.dirty='0';
			}
		}
		this._updateLocationCount(kind);
	},
	_locationChanged:function(kind,index,field){
		var data=this._locationData(kind);
		document.getElementById(data.prefix+'-'+field+'-'+index).dataset.dirty='1';
		this._updateLocationCount(kind);
	},
	_saveLocationRows:function(kind){
		var data=this._locationData(kind),offsets=this._hashOffsetMap();
		var fields=[['visit',data.hashes],['open',data.open]];
		for(var k=0;k<fields.length;k++){
			for(var i=0;i<fields[k][1].length;i++){
				var field=document.getElementById(data.prefix+'-'+fields[k][0]+'-'+i);
				if(!field || field.disabled || field.dataset.dirty!=='1')continue;
				var offset=offsets[fields[k][1][i]];
				if(typeof offset==='number')tempFile.writeU32(offset,field.checked?1:0);
				field.dataset.dirty='0';
			}
		}
	},
	_updateLocationCount:function(kind){
		var data=this._locationData(kind),host=document.getElementById(data.count);
		if(!host)return;
		var visit=0,open=0,present=0,visible=0;
		var filter=document.getElementById(data.filter);
		var query=(filter&&filter.value?filter.value:'').trim().toLowerCase();
		var groups=data.regions?{}:null;
		for(var i=0;i<data.hashes.length;i++){
			var row=document.getElementById(data.prefix+'-row-'+i);
			var shown=!query || (row && this._locationRowText(data,i).indexOf(query)>=0);
			if(row)row.hidden=!shown;
			if(groups && row){var region=data.regions[i];groups[region]=groups[region]||{visible:0,total:0};groups[region].total++;}
			if(!shown)continue;
			visible++;
			if(groups)groups[data.regions[i]].visible++;
			var visitField=document.getElementById(data.prefix+'-visit-'+i);
			if(!visitField || visitField.disabled)continue;
			present++;
			if(visitField.checked)visit++;
			if(document.getElementById(data.prefix+'-open-'+i).checked)open++;
		}
		if(groups){
			var list=document.getElementById(data.list);
			for(var region in groups){
				var group=list && list.querySelector('.location-group[data-region="'+region+'"]');
				if(!group)continue;
				group.hidden=groups[region].visible===0;
				group.querySelector('.location-group-title').textContent=region+(query?'（'+groups[region].visible+' / '+groups[region].total+' 座）':'（'+groups[region].total+' 座）');
			}
		}
		host.textContent='已访问 '+visit+' / '+present+'，'+(kind==='towers'?'地图':'传送点')+'开启 '+open+' / '+present+(query?'（筛选显示 '+visible+' 项）':'');
	},
	_filterLocationRows:function(kind){
		this._updateLocationCount(kind);
	},
	_getEquipmentCount:function(category, exceptIndex){
		var count=0;
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemId=this._loadItemName(i);
			if(!itemId)
				break;
			if(i!==exceptIndex && this._isEquipment(itemId) && this._getItemCategory(itemId)===category)
				count++;
		}
		return count;
	},
	_getPouchCapacity:function(category){
		var field=document.getElementById('select-pouch-'+category);
		if(field && !field.disabled && field.value!=='')
			return Number(field.value);
		return this._getModifierCapacity(category);
	},
	_getEquipmentCapacity:function(category){
		return Math.min(this._getPouchCapacity(category), this._getModifierCapacity(category));
	},
	_canAddEquipment:function(itemId, exceptIndex){
		if(!this._isEquipment(itemId))
			return true;
		var category=this._getItemCategory(itemId);
		return this._getEquipmentCount(category, exceptIndex)<this._getEquipmentCapacity(category);
	},
	_getMissingArrowId:function(){
		var used={};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemId=this._loadItemName(i);
			if(!itemId)break;
			used[itemId]=true;
		}
		for(var j=0; j<this.Constants.ARROW_IDS.length; j++)
			if(!used[this.Constants.ARROW_IDS[j]])
				return this.Constants.ARROW_IDS[j];
		return null;
	},
	_updatePouchControls:function(){
		var self=this;
		Object.keys(this.Constants.POUCH_LIMITS).forEach(function(category){
			var field=document.getElementById('select-pouch-'+category);
			var count=self._getEquipmentCount(category);
			var summary=document.getElementById('capacity-'+category);
			summary.textContent=field.disabled?' · 已有 '+count+' 件': ' · 已用 '+count+' / '+field.value+' 格';
			Array.from(field.options).forEach(function(option){
				if(!option.dataset.custom)
					option.disabled=Number(option.value)<count;
			});
		});
	},
	_onPouchChange:function(category){
		var field=document.getElementById('select-pouch-'+category);
		var config=this.Constants.POUCH_LIMITS[category];
		var value=Number(field.value);
		var count=this._getEquipmentCount(category);
		if(!Number.isInteger(value) || value<config.min || value>config.max || value<count){
			field.value=field.dataset.lastValue;
			MarcDialogs.alert('当前已有 '+count+' 件'+config.label+'，请先删除多余装备再缩小背包。');
			return;
		}
		field.dataset.lastValue=String(value);
		field.dataset.dirty='1';
		this._updatePouchControls();
	},
	_loadEquipmentSettings:function(){
		var self=this;
		Object.keys(this.Constants.POUCH_LIMITS).forEach(function(category){
			var config=self.Constants.POUCH_LIMITS[category];
			var field=document.getElementById('select-pouch-'+category);
			field.innerHTML='';
			field.disabled=typeof self.Offsets[config.offset]!=='number';
			if(field.disabled){
				field.add(new Option('当前存档无格数数据',''));
			}else{
				for(var value=config.min; value<=config.max; value++)
					field.add(new Option(value+' 格', String(value)));
				var raw=tempFile.readU32(self.Offsets[config.offset]);
				if(raw<config.min || raw>config.max){
					var custom=new Option('当前值 '+raw+' 格（自定义）', String(raw));
					custom.dataset.custom='1';
					field.add(custom);
				}
				field.value=String(raw);
				field.dataset.lastValue=String(raw);
			}
			field.dataset.dirty='0';
		});
		var setting=document.getElementById('master-sword-setting');
		var sword=document.getElementById('select-master-sword-level') || this.masterSwordSelect;
		if(!sword)return;
		if(setting && sword.parentElement!==setting)setting.appendChild(sword);
		this.masterSwordSelect=sword;
		var preview=document.getElementById('master-sword-preview') || this.masterSwordPreview;
		if(preview){
			if(setting && preview.parentElement!==setting)setting.appendChild(preview);
			this.masterSwordPreview=preview;
		}
		Array.from(sword.querySelectorAll('option[data-custom]')).forEach(function(option){option.remove()});
		var required=['MASTER_SWORD_POWER','MASTER_SWORD_FULL','TRIAL_JUNIOR','TRIAL_MIDDLE','TRIAL_SENIOR','TRIAL_FINISH'];
		sword.disabled=required.some(function(key){return typeof self.Offsets[key]!=='number'});
		if(sword.disabled){
			var unavailable=new Option('当前存档无试炼数据','unavailable');
			unavailable.dataset.custom='1';sword.add(unavailable);sword.value='unavailable';
		}else{
			var power=tempFile.readU32(this.Offsets.MASTER_SWORD_POWER);
			var full=tempFile.readU32(this.Offsets.MASTER_SWORD_FULL)!==0;
			var level=30+power;
			var trialMatches=[['TRIAL_JUNIOR',40],['TRIAL_MIDDLE',50],['TRIAL_SENIOR',60],['TRIAL_FINISH',60]].every(function(pair){
				return (tempFile.readU32(self.Offsets[pair[0]])!==0)===(level>=pair[1]);
			});
			if([30,40,50,60].indexOf(level)>=0 && full===(level===60) && trialMatches){
				sword.value=String(level);
			}else{
				var customSword=new Option((30+power)+' 自定义','custom');
				customSword.dataset.custom='1';sword.add(customSword);sword.value='custom';
			}
		}
		sword.dataset.dirty='0';
		this._updatePouchControls();
	},
	_updateMasterSwordPreview:function(){
		var detail=this.masterSwordPreview || document.getElementById('master-sword-preview');
		var field=this.masterSwordSelect || document.getElementById('select-master-sword-level');
		if(!detail || !field)return;
		if(field.disabled){detail.textContent='当前存档版本没有完整的试炼数据';return;}
		var level=Number(field.value);
		if(field.value==='custom')
			level=tempFile.readU32(this.Offsets.MASTER_SWORD_FULL)?60:30+tempFile.readU32(this.Offsets.MASTER_SWORD_POWER);
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemId=this._loadItemName(i);
			if(!itemId)break;
			if(itemId!=='Weapon_Sword_070')continue;
			var modifier=document.getElementById('select-modifier-weapons-'+i);
			var amount=document.getElementById('number-modifier-weapons-value-'+i);
			var durability=document.getElementById('number-item'+i);
			if(!modifier || !amount || !durability){detail.textContent='基础攻击 '+level;return;}
			var bonus=(Number(modifier.value)>>>0)&1 ? (Number(amount.value)|0) : 0;
			detail.textContent=(Number(durability.value)<=0?'耐久为 0；恢复后':'普通状态：')+'基础 '+level+(bonus>=0?' + ':' - ')+Math.abs(bonus)+' = '+(level+bonus);
			return;
		}
		detail.textContent='当前背包没有大师之剑';
	},
	_saveEquipmentSettings:function(){
		var self=this;
		Object.keys(this.Constants.POUCH_LIMITS).forEach(function(category){
			var field=document.getElementById('select-pouch-'+category);
			if(!field.disabled && field.dataset.dirty==='1'){
				tempFile.writeU32(self.Offsets[self.Constants.POUCH_LIMITS[category].offset], Number(field.value));
				field.dataset.dirty='0';
			}
		});
		var sword=this.masterSwordSelect || document.getElementById('select-master-sword-level');
		if(!sword)return;
		var hasMaster=this._hasMasterSword();
		if(!hasMaster)sword.dataset.dirty='0';
		if(hasMaster && !sword.disabled && sword.dataset.dirty==='1' && ['30','40','50','60'].indexOf(sword.value)>=0){
			var level=Number(sword.value);
			var flags={MASTER_SWORD_POWER:level-30,MASTER_SWORD_FULL:level===60,TRIAL_JUNIOR:level>=40,TRIAL_MIDDLE:level>=50,TRIAL_SENIOR:level>=60,TRIAL_ACTIVE:level>=40,TRIAL_ACTIVE2:level>=50,TRIAL_ACTIVE3:level>=60,TRIAL_FINISH:level>=60};
			if(level>=40)flags.TRIAL_ACTIVATED=true;
			Object.keys(flags).forEach(function(key){if(typeof self.Offsets[key]==='number')tempFile.writeU32(self.Offsets[key],Number(flags[key]))});
			sword.dataset.dirty='0';
		}
	},
	/* Resolve health offsets straight from the hash table; the ordered scan can
	   miss a field when a save stores its records in a different order. */
	_resolveHealthOffsets:function(){
		var map=this._hashOffsetMap();
		var hashes={MAX_HEARTS:0x2906f327,CURRENT_HEARTS:0xbe9bc993,MAX_STAMINA:0x3adff047,STAMINA_CURRENT:0x58af5eac};
		var offsets=this.Offsets;
		Object.keys(hashes).forEach(function(key){
			if(typeof map[hashes[key]]==='number')offsets[key]=map[hashes[key]];
		});
	},
	_loadChampionCooldowns:function(){
		var offsets=this._hashOffsetMap();
		this.Constants.CHAMPION_COOLDOWNS.forEach(function(entry){
			var input=document.getElementById(entry.id);
			if(!input)return;
			var fieldOffset=offsets[entry.field],castleOffset=offsets[entry.castle];
			var available=typeof fieldOffset==='number'||typeof castleOffset==='number';
			input.disabled=!available;
			input.dataset.dirty='0';
			if(!available){input.value='';return;}
			/* Display the field timer; the stored float stays untouched until edited. */
			var source=typeof fieldOffset==='number'?fieldOffset:castleOffset;
			input.value=String(Math.round(tempFile.readF32(source)*100)/100);
			input.oninput=function(){this.dataset.dirty='1';};
			input.onchange=function(){this.dataset.dirty='1';};
		});
	},
	_saveChampionCooldowns:function(){
		var offsets=this._hashOffsetMap();
		this.Constants.CHAMPION_COOLDOWNS.forEach(function(entry){
			var input=document.getElementById(entry.id);
			if(!input || input.disabled || input.dataset.dirty!=='1')return;
			var seconds=parseFloat(input.value);
			if(!isFinite(seconds) || seconds<0)return;
			if(typeof offsets[entry.field]==='number')tempFile.writeF32(offsets[entry.field],seconds);
			if(typeof offsets[entry.castle]==='number')tempFile.writeF32(offsets[entry.castle],seconds);
			input.dataset.dirty='0';
		});
	},
	_getArrayRecordCount:function(offset){
		if(typeof offset!=='number')
			return 0;
		var hash=tempFile.readU32(offset-4);
		var count=0;
		while(offset+count*8+4<=tempFile.fileSize && tempFile.readU32(offset-4+count*8)===hash)
			count++;
		return count;
	},
	_getCookingArrays:function(){
		return [
			{offset:this.Offsets.COOK_HEALTH_TIME, records:2, empty:[0,0]},
			{offset:this.Offsets.COOK_EFFECT0, records:2, empty:[0xbf800000,0]},
			{offset:this.Offsets.COOK_EFFECT1, records:2, empty:[0,0]},
			{offset:this.Offsets.COOK_MATERIAL0, records:16},
			{offset:this.Offsets.COOK_MATERIAL1, records:16},
			{offset:this.Offsets.COOK_MATERIAL2, records:16},
			{offset:this.Offsets.COOK_MATERIAL3, records:16},
			{offset:this.Offsets.COOK_MATERIAL4, records:16}
		];
	},
	addFoodPreset:function(){
		this._finishEditingItem();
		var select=document.getElementById('select-food-preset'),preset=BOTW_FOOD_PRESETS[Number(select.value)];if(!preset)return;
		this._addFoodDish(preset,this._foodQuantity('food-preset-quantity'));
	},
	_foodQuantity:function(id){
		var field=document.getElementById(id),value=field?Number(field.value):1;
		return Math.max(1,Math.min(999,Number.isFinite(value)?Math.floor(value):1));
	},
	_addFoodDish:function(preset,quantity){
		quantity=Math.max(1,Math.min(999,Number(quantity)||1));
		var i=document.querySelectorAll('.item-number').length,foodIndex=this._getFoodItemIndex(i),arrays=this._getCookingArrays();
		if(i>=this.Constants.MAX_ITEMS || arrays.some(function(data){return SavegameEditor._getArrayRecordCount(data.offset)<(foodIndex+1)*data.records;})){MarcDialogs.alert('料理栏已满或当前存档缺少料理数据。');return;}
		this.save();this._writeItemName(i,preset.item);tempFile.writeU32(this._getItemQuantityOffset(i),quantity);
		if(typeof this.Offsets.ITEMS_EQUIPPED==='number')tempFile.writeU32(this.Offsets.ITEMS_EQUIPPED+i*8,0);
		this._clearCookingSlot(foodIndex);
		for(var j=0;j<preset.ingredients.length;j++)this._writeString64(this.Offsets['COOK_MATERIAL'+j],preset.ingredients[j],foodIndex);
		tempFile.writeF32(this.Offsets.COOK_HEALTH_TIME+foodIndex*16,preset.health);tempFile.writeF32(this.Offsets.COOK_HEALTH_TIME+foodIndex*16+8,preset.time);
		tempFile.writeF32(this.Offsets.COOK_EFFECT0+foodIndex*16,preset.effect);tempFile.writeF32(this.Offsets.COOK_EFFECT0+foodIndex*16+8,preset.level);
		tempFile.writeF32(this.Offsets.COOK_EFFECT1+foodIndex*16,this._getFoodPresetPrice(preset));
		var row=this._createItemRow(i,'food');document.getElementById('container-food').appendChild(row);this._appendItemModifiers(i);row.scrollIntoView({block:'nearest',behavior:'smooth'});
	},
	_cookEffectLabel:function(effect,level){
		var labels={4:'耐热',5:'耐寒',6:'防电',10:'攻击力',11:'防御力',12:'静音',13:'移动速度',16:'防火'},numerals=['','一','二','三'];
		return labels[effect]?labels[effect]+numerals[level]+'级':'无效果';
	},
	_formatCookTime:function(seconds){return Math.floor(seconds/60)+':'+String(Math.round(seconds%60)).padStart(2,'0');},
	computeCookedDish:function(ids){
		ids=(ids||[]).filter(function(id){return !!BOTW_COOK_INGREDIENTS[id];});
		var solid=ids.filter(function(id){return id!=='Item_Enemy_52';});
		if(!solid.length)return null;
		var counts={},order=[];
		solid.forEach(function(id){
			var category=BOTW_COOK_INGREDIENTS[id].category;
			if(!counts[category]){counts[category]=0;order.push(category);}
			counts[category]++;
		});
		var category=order[0],max=0;
		order.forEach(function(key){if(counts[key]>max){max=counts[key];category=key;}});
		var dish=BOTW_COOK_DISH_TYPES['炒野菜（植物）'];
		Object.keys(BOTW_COOK_DISH_TYPES).forEach(function(key){if(BOTW_COOK_DISH_TYPES[key].key===category)dish=BOTW_COOK_DISH_TYPES[key];});
		var totals={},effectOrder=[];
		solid.forEach(function(id){
			var ingredient=BOTW_COOK_INGREDIENTS[id];
			if(!ingredient.effect)return;
			if(!totals[ingredient.effect]){totals[ingredient.effect]=0;effectOrder.push(ingredient.effect);}
			totals[ingredient.effect]+=ingredient.potency||2;
		});
		var effect=0,best=0;
		effectOrder.forEach(function(code){if(totals[code]>best){best=totals[code];effect=code;}});
		var level=0;
		if(effect){
			level=best<=2?1:best<=4?2:3;
			if(effect===4||effect===5||effect===16)level=Math.min(level,2);
		}
		var horn=ids.indexOf('Item_Enemy_52')>=0;
		var time=horn?1800:ids.length*50;
		var health=ids.reduce(function(sum,id){return sum+(BOTW_COOK_INGREDIENTS[id].health||0);},0);
		var summary={},summaryOrder=[];
		ids.forEach(function(id){
			var name=BOTW_COOK_INGREDIENTS[id].name;
			if(!summary[name]){summary[name]=0;summaryOrder.push(name);}
			summary[name]++;
		});
		var effectLabel=this._cookEffectLabel(effect,level);
		var duration=time>0?this._formatCookTime(time):'—';
		var result={
			group:dish.label,
			name:dish.label+' · '+effectLabel+' · '+duration+' · '+summaryOrder.map(function(name){return name+'×'+summary[name];}).join(' + '),
			item:dish.item,
			ingredients:ids,
			effect:effect,
			level:level,
			health:health,
			time:time
		};
		result.price=this._getFoodPresetPrice(result);
		return result;
	},
	_initCookCalculator:function(){
		var host=document.getElementById('cook-slots');
		if(!host||host.children.length)return;
		var categories={vegetable:'植物',mushroom:'蘑菇',fruit:'水果',fish:'鱼类',insect:'昆虫',other:'其他'};
		var byCategory={};
		Object.keys(BOTW_COOK_INGREDIENTS).forEach(function(id){
			var ingredient=BOTW_COOK_INGREDIENTS[id];
			(byCategory[ingredient.category]=byCategory[ingredient.category]||[]).push(ingredient);
		});
		for(var slot=0;slot<5;slot++){
			var select=document.createElement('select');
			select.id='cook-slot-'+slot;
			select.setAttribute('aria-label','料理材料 '+(slot+1));
			select.appendChild(new Option('（空）',''));
			Object.keys(categories).forEach(function(category){
				var list=byCategory[category];
				if(!list)return;
				var group=document.createElement('optgroup');
				group.label=categories[category];
				list.sort(function(a,b){return a.name.localeCompare(b.name,'zh');});
				list.forEach(function(ingredient){group.appendChild(new Option(ingredient.name,ingredient.id));});
				select.appendChild(group);
			});
			select.addEventListener('change',function(){SavegameEditor.renderCookPreview();},false);
			host.appendChild(select);
		}
	},
	renderCookPreview:function(){
		var preview=document.getElementById('cook-preview');
		if(!preview)return;
		var ids=[];
		for(var slot=0;slot<5;slot++){
			var select=document.getElementById('cook-slot-'+slot);
			if(select && select.value)ids.push(select.value);
		}
		var dish=this.computeCookedDish(ids);
		preview.textContent=dish?dish.name+' · 回复 '+(dish.health/4)+' 心 · 售价 '+dish.price+' 卢比':'';
	},
	addCookedDish:function(){
		this._finishEditingItem();
		var ids=[];
		for(var slot=0;slot<5;slot++){
			var select=document.getElementById('cook-slot-'+slot);
			if(select && select.value)ids.push(select.value);
		}
		var dish=this.computeCookedDish(ids);
		if(!dish)return;
		this._addFoodDish(dish,this._foodQuantity('cook-quantity'));
	},
	_getFoodPresetPrice:function(preset){
		var total=preset.ingredients.reduce(function(sum,id){return sum+(BOTW_INGREDIENT_PRICES[id]||0);},0),mult=[0,1.5,1.8,2.1,2.4,2.8][preset.ingredients.length]||0;
		return Math.ceil(Math.floor(total*mult)/10)*10;
	},
	renderFoodPresetPreview:function(){
		var select=document.getElementById('select-food-preset'),preview=document.getElementById('food-preset-preview');
		if(!select || !preview)return;
		var preset=BOTW_FOOD_PRESETS[Number(select.value)];
		if(!preset){preview.textContent='';return;}
		var effect;
		if(preset.effect===2)
			effect='生命 +'+(preset.level/4)+' 心';
		else if(preset.effect===14)
			effect='精力 +'+(preset.level/1000)+' 圈';
		else if(preset.effect===15)
			effect='毅力 +'+(preset.level/5)+' 圈';
		else{
			var labels={4:'耐热',5:'耐寒',6:'防电',10:'攻击力',11:'防御力',12:'静音',13:'移动速度',16:'防火'},numerals=['','一','二','三'];
			effect=labels[preset.effect]?labels[preset.effect]+numerals[preset.level]+'级':'无效果';
		}
		var counts={},order=[];
		preset.ingredients.forEach(function(id){
			var name=SavegameEditor._getItemTranslation(id).replace(/<[^>]*>/g,'');
			if(!counts[name]){counts[name]=0;order.push(name);}
			counts[name]++;
		});
		if(preset.note)effect=preset.note;
		var duration=preset.time>0?Math.floor(preset.time/60)+':'+String(Math.floor(preset.time%60)).padStart(2,'0'):'—';
		preview.textContent=preset.group+' · '+effect+' · '+duration+' · '+order.map(function(name){return name+'×'+counts[name];}).join(' + ')+' · 售价 '+this._getFoodPresetPrice(preset)+' 卢比';
	},
	_getFoodItemIndex:function(i){
		var index=0;
		for(var j=0; j<i; j++){
			if(this._getItemCategory(this._loadItemName(j))==='food')
				index++;
		}
		return index;
	},
	_removeCookingSlot:function(index){
		var arrays=this._getCookingArrays();
		for(var a=0; a<arrays.length; a++){
			var data=arrays[a];
			var capacity=Math.floor(this._getArrayRecordCount(data.offset)/data.records);
			if(index>=capacity)
				continue;
			for(var slot=index; slot<capacity-1; slot++){
				for(var r=0; r<data.records; r++)
					tempFile.writeU32(data.offset+(slot*data.records+r)*8, tempFile.readU32(data.offset+((slot+1)*data.records+r)*8));
			}
			for(var r=0; r<data.records; r++)
				tempFile.writeU32(data.offset+((capacity-1)*data.records+r)*8, data.empty?data.empty[r]:0);
		}
	},
	_clearCookingSlot:function(index){
		var arrays=this._getCookingArrays();
		for(var a=0; a<arrays.length; a++){
			var data=arrays[a];
			if(index>=Math.floor(this._getArrayRecordCount(data.offset)/data.records))
				continue;
			for(var r=0; r<data.records; r++)
				tempFile.writeU32(data.offset+(index*data.records+r)*8, data.empty?data.empty[r]:0);
		}
	},
	_getFoodIngredients:function(i){
		if(this._getItemCategory(this._loadItemName(i))!=='food')
			return [];
		var foodIndex=this._getFoodItemIndex(i);
		var ingredients=[];
		for(var slot=0; slot<5; slot++){
			var offset=this.Offsets['COOK_MATERIAL'+slot];
			if(this._getArrayRecordCount(offset)<(foodIndex+1)*16)
				continue;
			var itemId=this._readString64(offset, foodIndex);
			if(itemId && itemId!=='_none')
				ingredients.push({id:itemId, slot:slot});
		}
		return ingredients;
	},
	_renderFoodIngredients:function(i, itemRow){
		var r=itemRow || this._getRowFromItemNumber(i);
		var cell=r.children[2],nameCell=r.children[1];
		var staleEffect=nameCell && nameCell.querySelector('.food-effect');
		if(staleEffect)staleEffect.remove();
		if(this._getItemCategory(this._loadItemName(i))!=='food'){
			cell.classList.remove('food-ingredients');
			cell.removeAttribute('aria-label');
			return;
		}
		cell.innerHTML='';
		cell.classList.add('food-ingredients');
		cell.setAttribute('aria-label', '料理食材');
		var foodIndex=this._getFoodItemIndex(i),effectOffset=this.Offsets.COOK_EFFECT0,timeOffset=this.Offsets.COOK_HEALTH_TIME;
		if(this._getArrayRecordCount(effectOffset)>=(foodIndex+1)*2 && this._getArrayRecordCount(timeOffset)>=(foodIndex+1)*2){
			var effect=tempFile.readF32(effectOffset+foodIndex*16),level=tempFile.readF32(effectOffset+foodIndex*16+8),duration=tempFile.readF32(timeOffset+foodIndex*16+8),names={4:'耐热',5:'耐寒',6:'防电',10:'攻击',11:'防御',12:'静音',13:'速度',16:'防火'};
			if(names[effect] && level>0 && nameCell){
				var label=document.createElement('span');
				label.className='food-effect';
				label.textContent=names[effect]+' '+level+'级'+(duration>0?' · '+Math.floor(duration/60)+':'+String(Math.floor(duration%60)).padStart(2,'0'):'');
				var nameSpan=nameCell.querySelector('.item-name');
				if(nameSpan && nameSpan.parentElement===nameCell)
					nameSpan.insertAdjacentElement('afterend', label);
				else
					nameCell.appendChild(label);
			}
		}
		var ingredients=this._getFoodIngredients(i);
		for(var j=0; j<ingredients.length; j++){
			var ingredient=ingredients[j];
			var icon=document.createElement('span');
			icon.className='ingredient-icon';
			icon.dataset.itemId=ingredient.id;
			icon.dataset.slot=ingredient.slot;
			var name=document.createElement('span');
			name.innerHTML=this._getItemTranslation(ingredient.id);
			icon.title=name.textContent;
			var img=new Image();
			img.alt=name.textContent;
			BOTW_Icons.setIcon(img, ingredient.id);
			icon.appendChild(img);
			cell.appendChild(icon);
		}
		if(!ingredients.length){
			var empty=document.createElement('span');
			empty.className='food-ingredients-empty';
			empty.textContent='无食材信息';
			cell.appendChild(empty);
		}
	},
	_getMaterialTypeKey:function(itemId){
		var materials=BOTW_Data.Translations.find(function(group){return group.id==='materials'}).items;
		var base=itemId.replace(/_00$/, '');
		if(materials[base])
			itemId=base;
		return itemId.replace(/^Item_MushroomGet_/, 'Item_Mushroom_')
			.replace(/^Item_Plant_/, 'Item_PlantGet_')
			.replace(/^Item_InsectGet_/, 'Animal_Insect_')
			.replace(/^Item_Enemy_Put_57$/, 'Item_Enemy_57');
	},
	_getUsedMaterialTypes:function(){
		var used={};
		for(var j=0; j<this.Constants.MAX_ITEMS; j++){
			var itemId=this._loadItemName(j);
			if(!itemId)
				break;
			if(this._getItemCategory(itemId)==='materials')
				used[this._getMaterialTypeKey(itemId)]=true;
		}
		return used;
	},
	_getAvailableMaterialIds:function(i, used){
		var currentId=i>=0?this._loadItemName(i):'';
		used=used || this._getUsedMaterialTypes();
		var materials=BOTW_Data.Translations.find(function(group){return group.id==='materials'}).items;
		var currentKey=this._getMaterialTypeKey(currentId);
		var seen={};
		var available=[];
		for(var id in materials){
			var key=this._getMaterialTypeKey(id);
			if(seen[key])
				continue;
			seen[key]=true;
			if(key===currentKey)
				available.push(currentId);
			else if(!used[key])
				available.push(materials[key]?key:id);
		}
		return available;
	},
	_updateMaterialSelector:function(i, itemRow){
		var r=itemRow || this._getRowFromItemNumber(i);
		var isMaterial=this._getItemCategory(this._loadItemName(i))==='materials';
		var name=r.querySelector('.item-name');
		var materialSelect=r.querySelector('.material-type');
		name.hidden=isMaterial;
		if(!isMaterial){
			if(materialSelect)
				materialSelect.remove();
			return;
		}
		if(!materialSelect){
			materialSelect=document.createElement('select');
			materialSelect.className='material-type';
			materialSelect.dataset.itemIndex=i;
			materialSelect.setAttribute('aria-label', '修改材料类型 #'+i);
			materialSelect.addEventListener('change', function(){SavegameEditor.editItem2(Number(this.dataset.itemIndex), this.value)}, false);
			r.children[1].appendChild(materialSelect);
		}
	},
	_refreshMaterialSelectors:function(){
		var materials=BOTW_Data.Translations.find(function(group){return group.id==='materials'}).items;
		var used=this._getUsedMaterialTypes();
		var selectors=document.querySelectorAll('.material-type');
		for(var j=0; j<selectors.length; j++){
			var selector=selectors[j];
			var i=Number(selector.dataset.itemIndex);
			var currentId=this._loadItemName(i);
			var available=this._getAvailableMaterialIds(i, used);
			selector.innerHTML='';
			for(var n=0; n<available.length; n++){
				var option=document.createElement('option');
				option.value=available[n];
				option.textContent=materials[available[n]];
				selector.appendChild(option);
			}
			selector.value=currentId;
		}
	},
	_filterSharedMaterialOptions:function(i){
		var available=this._getAvailableMaterialIds(i);
		var options=this.selectItem.categories.materials.children;
		for(var j=0; j<options.length; j++)
			options[j].disabled=available.indexOf(options[j].value)===-1;
	},
	_getHeroSoulKind:function(id){
		var match=/^Obj_(?:DLC_)?HeroSoul_(Zora|Rito|Goron|Gerudo)$/.exec(id);
		return match?match[1]:null;
	},
	_getAvailableOtherIds:function(exceptIndex){
		var used={},heroes={};
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);if(!id)break;
			if(i===exceptIndex)continue;
			if(this._getItemCategory(id)==='other'){used[id]=true;var kind=this._getHeroSoulKind(id);if(kind)heroes[kind]=true;}
		}
		var self=this;
		return Object.keys(BOTW_Data.Translations.find(function(group){return group.id==='other'}).items).filter(function(id){
			var kind=self._getHeroSoulKind(id);
			return !used[id] && (!kind || (!heroes[kind] && (id.indexOf('Obj_DLC_')!==0 || self._searchHash(self.Constants.HERO_SOUL_FLAGS[kind][1])!==false)));
		});
	},
	_filterSharedOtherOptions:function(i){
		var available=this._getAvailableOtherIds(i),current=this._loadItemName(i);
		Array.from(this.selectItem.categories.other.children).forEach(function(option){option.disabled=option.value!==current && available.indexOf(option.value)===-1});
	},
	_updateHeroSelector:function(i,itemRow){
		var row=itemRow || this._getRowFromItemNumber(i),id=this._loadItemName(i),kind=this._getHeroSoulKind(id);
		var selector=row.querySelector('.hero-type'),name=row.querySelector('.item-name');
		if(!kind){if(selector)selector.remove();return;}
		name.hidden=true;
		if(!selector){
			selector=document.createElement('select');selector.className='hero-type';
			selector.setAttribute('aria-label','切换英杰技能普通版或强化版');
			selector.addEventListener('change',function(){SavegameEditor.editItem2(Number(this.closest('.row-items').dataset.itemIndex),this.value)});
			row.children[1].appendChild(selector);
		}
		selector.innerHTML='';
		selector.hidden=false;
		var catalog=BOTW_Data.Translations.find(function(group){return group.id==='other'}).items;
		var plusAvailable=this._searchHash(this.Constants.HERO_SOUL_FLAGS[kind][1])!==false;
		['Obj_HeroSoul_'+kind,'Obj_DLC_HeroSoul_'+kind].forEach(function(value){var option=new Option(catalog[value],value);if(value.indexOf('Obj_DLC_')===0 && !plusAvailable && value!==id)option.disabled=true;selector.add(option)});
		selector.value=id;
	},
	_rememberModifierValue:function(category, value){
		value=Number(value)>>>0;
		if(!this._modifierExtras)
			this._modifierExtras={weapons:[],bows:[],shields:[]};
		var extras=this._modifierExtras[category];
		if(!extras || BOTW_Data.MODIFIERS.some(function(option){return (Number(option.value)>>>0)===value}) || extras.some(function(option){return option.value===value}))
			return;
		var option={value:value, name:'未知 '+this._toHexInt(value)};
		extras.push(option);
		/* Share with existing controls without replacing their nodes or selections. */
		var selectors=document.querySelectorAll('#container-'+category+' select[id^="select-modifier-"]');
		for(var j=0; j<selectors.length; j++){
			var selector=selectors[j];
			if(Array.from(selector.options).some(function(item){return Number(item.value)===value}))
				continue;
			var element=document.createElement('option');
			element.value=value;
			element.textContent=option.name;
			selector.appendChild(element);
		}
	},
	_collectModifierOptions:function(){
		this._modifierExtras={weapons:[],bows:[],shields:[]};
		var indices={weapons:0,bows:0,shields:0};
		var capacities={weapons:this._getModifierCapacity('weapons'),bows:this._getModifierCapacity('bows'),shields:this._getModifierCapacity('shields')};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemId=this._loadItemName(i);
			if(!itemId)
				break;
			if(!this._isEquipment(itemId))
				continue;
			var category=this._getItemCategory(itemId);
			var index=indices[category]++;
			if(index<capacities[category])
				this._rememberModifierValue(category, tempFile.readU32(this._getModifierOffset1(category)+index*8));
		}
	},
	_getModifierOptions:function(category, currentValue){
		this._rememberModifierValue(category, currentValue);
		return BOTW_Data.MODIFIERS.map(function(option){return {value:Number(option.value)>>>0, name:option.name}}).concat(this._modifierExtras[category] || []);
	},
	_appendItemModifiers:function(i, modifier, modifierValue){
		var itemId=this._loadItemName(i);
		if(!this._isEquipment(itemId))
			return;
		var category=this._getItemCategory(itemId);
		var index=this._getItemModifierIndex(i, category);
		if(typeof modifier==='undefined'){
			var hasSlot=index<this._getModifierCapacity(category);
			modifier=hasSlot?tempFile.readU32(this._getModifierOffset1(category)+index*8):0;
			modifierValue=hasSlot?tempFile.readU32(this._getModifierOffset2(category)+index*8):0;
		}
		var additional=this._getRowFromItemNumber(i).children[2];
		additional.innerHTML='';
		var modifierSelect=select('modifier-'+category+'-'+i, this._getModifierOptions(category, modifier));
		modifierSelect.value=modifier;
		modifierSelect.addEventListener('change', function(){SavegameEditor._updateItemPower(SavegameEditor._itemIndexFromElement(this,i));SavegameEditor._updateMasterSwordPreview()}, false);
		additional.appendChild(modifierSelect);
		var modifierInput=inputNumber('modifier-'+category+'-value-'+i, 0, 0xffffffff, modifierValue);
		modifierInput.addEventListener('input', function(){SavegameEditor._updateItemPower(SavegameEditor._itemIndexFromElement(this,i));SavegameEditor._updateMasterSwordPreview()}, false);
		modifierInput.addEventListener('change', function(){SavegameEditor._updateItemPower(SavegameEditor._itemIndexFromElement(this,i));SavegameEditor._updateMasterSwordPreview()}, false);
		additional.appendChild(modifierInput);
		if(category==='shields'){
			var factorLabel=document.createElement('label');
			factorLabel.className='surf-factor';
			factorLabel.title='冲浪修饰的摩擦倍率；选择该修饰会替换原有修饰词条。';
			factorLabel.appendChild(document.createTextNode('冲浪摩擦倍率'));
			var factor=document.createElement('input');
			factor.type='number'; factor.min='0'; factor.max='1000'; factor.step='0.001';
			factor.setAttribute('aria-label','冲浪摩擦倍率');
			factorLabel.appendChild(factor);
			additional.appendChild(factorLabel);
			function refreshFactor(){
				var code=Number(modifierSelect.value)>>>0;
				factorLabel.hidden=code!==0x80 && code!==0x80000080;
				if(!factorLabel.hidden)factor.value=String((Number(modifierInput.value)>>>0)/1000);
			}
			modifierSelect.addEventListener('change', refreshFactor);
			modifierInput.addEventListener('input', refreshFactor);
			modifierInput.addEventListener('change', refreshFactor);
			factor.addEventListener('change', function(){
				var value=Number(factor.value);
				if(factor.value==='' || !Number.isFinite(value) || value<0 || value>1000){refreshFactor();return;}
				modifierInput.value=String(Math.round(value*1000));
				refreshFactor();
			});
			refreshFactor();
		}
		this._updateItemPower(i);
	},
	_updateItemDeleteButton:function(i, itemRow){
		var r=itemRow || this._getRowFromItemNumber(i);
		var actions=r.querySelector('.item-actions');
		var category=this._getItemCategory(this._loadItemName(i));
		if(this.Constants.DELETABLE_CATEGORIES.indexOf(category)===-1){
			if(actions)
				actions.remove();
			return;
		}
		var deleteButton=actions && actions.querySelector('.item-delete');
		if(!actions){
			actions=document.createElement('div');
			actions.className='item-actions';
			deleteButton=button('删除', 'item-delete', function(){SavegameEditor.removeItem(Number(this.closest('.row-items').dataset.itemIndex))});
			deleteButton.type='button';
			actions.appendChild(deleteButton);
			r.appendChild(actions);
		}
		var itemLabel=r.querySelector('.item-name').textContent+' #'+i;
		deleteButton.setAttribute('aria-label', '删除'+itemLabel);
		var copyButton=actions.querySelector('.item-copy');
		if(this.Constants.COPYABLE_CATEGORIES.indexOf(category)>=0){
			if(!copyButton){
				copyButton=button('复制', 'item-copy', function(){SavegameEditor.copyItem(Number(this.closest('.row-items').dataset.itemIndex))});
				copyButton.type='button';
				actions.insertBefore(copyButton, deleteButton);
			}
			copyButton.setAttribute('aria-label', '复制'+itemLabel);
		}else if(copyButton){
			copyButton.remove();
		}
		var upgradeButton=actions.querySelector('.item-upgrade');
		if(category==='clothes'){
			if(!upgradeButton){
				upgradeButton=button('升级', 'item-upgrade', function(){SavegameEditor.upgradeClothes(Number(this.closest('.row-items').dataset.itemIndex))});
				upgradeButton.type='button';
				actions.insertBefore(upgradeButton, deleteButton);
			}
			var next=this._getNextClothesUpgradeId(this._loadItemName(i));
			upgradeButton.disabled=!next;
			upgradeButton.title=next?'升级到 '+this._getItemTranslation(next).replace(/<[^>]*>/g,''):'已是最高等级';
			upgradeButton.setAttribute('aria-label', (next?'升级':'已是最高等级，无法升级')+itemLabel);
		}else if(upgradeButton){
			upgradeButton.remove();
		}
	},
	_createItemRow:function(i,itemCat){
		var itemNameId=this._loadItemName(i);
		var isClothes=this._getItemCategory(itemNameId)==='clothes';
		var itemVal=itemCat===false?(isClothes?0:(this._isEquipment(itemNameId)?100:1)):tempFile.readU32(this._getItemQuantityOffset(i));

		var img=new Image();
		img.id='icon'+i;
		img.src=BOTW_Icons.getBlankIcon();

		/*img.addEventListener('error', function(){
			img.src=BOTW_Icons.getBlankIcon();
		}, false);*/

		var itemNumber=document.createElement('span');
		itemNumber.className='item-number';
		itemNumber.innerHTML='#'+i;

		var span=document.createElement('span');
		span.className='item-name clickable';
		span.id='item-name'+i;
		span.innerHTML=this._getItemTranslation(itemNameId);
		span.addEventListener('click', function(){
			SavegameEditor.editItem(Number(this.closest('.row-items').dataset.itemIndex));
		}, false);


		var input;
		if(isClothes){
			input=select('item'+i, BOTW_Data.DYE_COLORS, function(){
				BOTW_Icons.setIcon(img, SavegameEditor._loadItemName(Number(this.closest('.row-items').dataset.itemIndex)), parseInt(this.value));
			});
			input.value=itemVal;

			BOTW_Icons.setIcon(img, itemNameId, itemVal);
		}else{
			input=inputNumber('item'+i, 0, this._getItemMaximumQuantity(itemNameId), itemVal);
			this._configureItemValueInput(input,itemNameId,itemVal);
			BOTW_Icons.setIcon(img, itemNameId);
		}
		if(this._getItemCategory(itemNameId)==='weapons'){
			input.addEventListener('input', function(){SavegameEditor._updateMasterSwordPreview()}, false);
			input.addEventListener('change', function(){SavegameEditor._updateMasterSwordPreview()}, false);
		}

		var r=row([1,6,3,2],
			img,
			span,
			document.createElement('div'), /* modifier column 修饰列 */
			input
		);
		r.className+=' row-items';
		r.dataset.itemIndex=i;
		r.children[1].appendChild(itemNumber);
		var dragHandle=document.createElement('span');
		dragHandle.className='item-drag-handle';
		dragHandle.textContent='⠿';
		dragHandle.title='拖动调整顺序';
		dragHandle.setAttribute('aria-label','拖动调整物品 #'+i+' 顺序');
		r.children[1].appendChild(dragHandle);
		this._updateItemPower(i, r);
		this._updateMaterialSelector(i, r);
		this._updateHeroSelector(i, r);
		this._renderFoodIngredients(i, r);
		this._updateItemDeleteButton(i, r);
		this._updateItemEquip(i, r);
		return r;
	},

	_reindexItemRow:function(itemRow, i){
		itemRow.dataset.itemIndex=i;
		var elements=itemRow.querySelectorAll('[id]');
		for(var j=0; j<elements.length; j++){
			if(/^(icon|item-name|number-item|select-item|select-modifier-|number-modifier-)/.test(elements[j].id))
				elements[j].id=elements[j].id.replace(/\d+$/, String(i));
		}
		itemRow.querySelector('.item-number').textContent='#'+i;
		var dragHandle=itemRow.querySelector('.item-drag-handle');
		if(dragHandle)dragHandle.setAttribute('aria-label','拖动调整物品 #'+i+' 顺序');
		var materialSelect=itemRow.querySelector('.material-type');
		if(materialSelect){
			materialSelect.dataset.itemIndex=i;
			materialSelect.setAttribute('aria-label', '修改材料类型 #'+i);
		}
		this._updateItemDeleteButton(i, itemRow);
	},
	/* Deleting an item shifts the modifier and cooking arrays too, so the remaining
	   rows have to re-read their own modifier cell, badge and ingredients. */
	_refreshShiftedRows:function(rows){
		for(var j=0; j<rows.length; j++){
			var row=rows[j];
			if(!row.isConnected)
				continue;
			var index=Number(row.dataset.itemIndex);
			var itemId=this._loadItemName(index);
			if(!itemId)
				continue;
			this._updateItemDeleteButton(index, row);
			this._updateItemPower(index, row);
			this._updateItemEquip(index, row);
			if(this._isEquipment(itemId)){
				row.children[2].innerHTML='';
				this._appendItemModifiers(index);
			}else if(this._getItemCategory(itemId)==='food'){
				this._renderFoodIngredients(index, row);
			}
		}
	},
	_getItemCount:function(){
		return document.querySelectorAll('.item-number').length;
	},
	_getItemIndicesForCategory:function(category){
		var indices=[],count=this._getItemCount();
		for(var i=0; i<count; i++){
			if(this._getItemCategory(this._loadItemName(i))===category)
				indices.push(i);
		}
		return indices;
	},
	_readCookingSlot:function(index){
		var arrays=this._getCookingArrays(),slot=[];
		for(var a=0; a<arrays.length; a++){
			var data=arrays[a];
			var capacity=Math.floor(this._getArrayRecordCount(data.offset)/data.records);
			if(index>=capacity){
				slot.push(null);
				continue;
			}
			var words=[];
			for(var r=0; r<data.records; r++)
				words.push(tempFile.readU32(data.offset+(index*data.records+r)*8));
			slot.push(words);
		}
		return slot;
	},
	_writeCookingSlot:function(index,slot){
		this._clearCookingSlot(index);
		if(!slot)
			return;
		var arrays=this._getCookingArrays();
		for(var a=0; a<arrays.length; a++){
			var data=arrays[a];
			var capacity=Math.floor(this._getArrayRecordCount(data.offset)/data.records);
			if(index>=capacity || !slot[a])
				continue;
			for(var r=0; r<data.records; r++)
				tempFile.writeU32(data.offset+(index*data.records+r)*8,slot[a][r]);
		}
	},
	_readItemRecord:function(i,category,equipmentIndex,foodIndex){
		var record={
			name:this._loadItemName(i),
			quantity:tempFile.readU32(this._getItemQuantityOffset(i)),
			equipped:typeof this.Offsets.ITEMS_EQUIPPED==='number'?tempFile.readU32(this.Offsets.ITEMS_EQUIPPED+i*8):0
		};
		if(this._isEquipment(record.name) && equipmentIndex<this._getModifierCapacity(category)){
			record.modifier=tempFile.readU32(this._getModifierOffset1(category)+equipmentIndex*8);
			record.modifierValue=tempFile.readU32(this._getModifierOffset2(category)+equipmentIndex*8);
		}
		if(category==='food')
			record.cooking=this._readCookingSlot(foodIndex);
		return record;
	},
	_writeItemRecord:function(i,record,category,equipmentIndex,foodIndex){
		this._writeItemName(i,record.name);
		tempFile.writeU32(this._getItemQuantityOffset(i),record.quantity);
		if(typeof this.Offsets.ITEMS_EQUIPPED==='number')
			tempFile.writeU32(this.Offsets.ITEMS_EQUIPPED+i*8,record.equipped);
		if(this._isEquipment(record.name) && equipmentIndex<this._getModifierCapacity(category)){
			tempFile.writeU32(this._getModifierOffset1(category)+equipmentIndex*8,record.modifier||0);
			tempFile.writeU32(this._getModifierOffset2(category)+equipmentIndex*8,record.modifierValue||0);
		}
		if(category==='food')
			this._writeCookingSlot(foodIndex,record.cooking);
	},
	moveItem:function(from,to,after){
		from=Number(from);
		to=Number(to);
		if(!Number.isInteger(from) || !Number.isInteger(to) || from===to)
			return false;
		this._finishEditingItem();
		var category=this._getItemCategory(this._loadItemName(from));
		if(this.Constants.DELETABLE_CATEGORIES.indexOf(category)===-1 || this._getItemCategory(this._loadItemName(to))!==category)
			return false;
		var slots=this._getItemIndicesForCategory(category);
		var fromPos=slots.indexOf(from),toPos=slots.indexOf(to);
		if(fromPos<0 || toPos<0)
			return false;

		/* Commit visible edits before moving the records. */
		this.save();
		var records=[],equipmentIndex=0,foodIndex=0;
		for(var i=0; i<slots.length; i++){
			var slot=slots[i];
			var equipment=this._isEquipment(this._loadItemName(slot));
			records.push(this._readItemRecord(slot,category,equipmentIndex,foodIndex));
			if(equipment)equipmentIndex++;
			if(category==='food')foodIndex++;
		}
		var moved=records.splice(fromPos,1)[0];
		var insertPos=toPos+(after?1:0);
		if(fromPos<insertPos)insertPos--;
		if(insertPos<0)insertPos=0;
		if(insertPos>records.length)insertPos=records.length;
		records.splice(insertPos,0,moved);

		equipmentIndex=0;
		foodIndex=0;
		for(var i=0; i<slots.length; i++){
			var record=records[i];
			var equipment=this._isEquipment(record.name);
			this._writeItemRecord(slots[i],record,category,equipmentIndex,foodIndex);
			if(equipment)equipmentIndex++;
			if(category==='food')foodIndex++;
		}

		var scrollX=window.scrollX,scrollY=window.scrollY;
		this._loadItems();
		this._updatePouchControls();
		this._updateMasterSwordPreview();
		window.scrollTo(scrollX,scrollY);
		return true;
	},
	_initItemDragging:function(){
		var self=this;
		this._dragItemIndex=null;
		this._dragItemCategory=null;
		this._dragPointerId=null;
		this._dragTargetIndex=null;
		this._dragTargetAfter=false;
		this._dragMoved=false;
		function rowFromPoint(x,y){
			var node=document.elementFromPoint(x,y);
			return node && node.closest ? node.closest('.row-items[data-item-index]') : null;
		}
		document.addEventListener('pointerdown',function(e){
			var handle=e.target && e.target.closest ? e.target.closest('.item-drag-handle') : null;
			var itemRow=handle && handle.closest('.row-items[data-item-index]');
			if(!itemRow || (e.pointerType==='mouse' && e.button!==0))
				return;
			e.preventDefault();
			self._dragItemIndex=Number(itemRow.dataset.itemIndex);
			self._dragItemCategory=self._getItemCategory(self._loadItemName(self._dragItemIndex));
			self._dragPointerId=e.pointerId;
			self._dragStartX=e.clientX;
			self._dragStartY=e.clientY;
			self._dragTargetIndex=null;
			self._dragMoved=false;
			itemRow.classList.add('dragging');
			document.body.classList.add('item-dragging');
			if(handle.setPointerCapture){
				try{handle.setPointerCapture(e.pointerId);}catch(err){}
			}
		},{passive:false});
		document.addEventListener('pointermove',function(e){
			if(self._dragItemIndex===null || e.pointerId!==self._dragPointerId)
				return;
			if(e.pointerType==='mouse' && e.buttons===0){
				self._clearItemDragState();
				return;
			}
			if(!self._dragMoved && Math.abs(e.clientX-self._dragStartX)<3 && Math.abs(e.clientY-self._dragStartY)<3)
				return;
			self._dragMoved=true;
			e.preventDefault();
			/* Long pouches need to scroll while the pointer is held near an edge. */
			var margin=52;
			if(e.clientY<margin)
				window.scrollBy(0,-Math.ceil((margin-e.clientY)/4));
			else if(e.clientY>window.innerHeight-margin)
				window.scrollBy(0,Math.ceil((e.clientY-(window.innerHeight-margin))/4));
			var itemRow=rowFromPoint(e.clientX,e.clientY);
			if(!itemRow || self._getItemCategory(self._loadItemName(Number(itemRow.dataset.itemIndex)))!==self._dragItemCategory){
				Array.from(document.querySelectorAll('.row-items.drag-over')).forEach(function(row){row.classList.remove('drag-over');});
				self._dragTargetIndex=null;
				return;
			}
			Array.from(document.querySelectorAll('.row-items.drag-over')).forEach(function(row){
				if(row!==itemRow)row.classList.remove('drag-over');
			});
			itemRow.classList.add('drag-over');
			var rect=itemRow.getBoundingClientRect();
			self._dragTargetAfter=e.clientY>rect.top+rect.height/2;
			self._dragTargetIndex=Number(itemRow.dataset.itemIndex);
		},{passive:false});
		document.addEventListener('pointerup',function(e){
			if(self._dragItemIndex===null || e.pointerId!==self._dragPointerId)
				return;
			var from=self._dragItemIndex,to=self._dragTargetIndex,after=self._dragTargetAfter,moved=self._dragMoved;
			self._clearItemDragState();
			if(moved && typeof to==='number')
				self.moveItem(from,to,after);
		});
		document.addEventListener('pointercancel',function(){
			self._clearItemDragState();
		});
		window.addEventListener('blur',function(){
			self._clearItemDragState();
		});
	},
	_clearItemDragState:function(){
		Array.from(document.querySelectorAll('.row-items.dragging, .row-items.drag-over')).forEach(function(row){
			row.classList.remove('dragging');
			row.classList.remove('drag-over');
		});
		document.body.classList.remove('item-dragging');
		this._dragItemIndex=null;
		this._dragItemCategory=null;
		this._dragPointerId=null;
		this._dragTargetIndex=null;
		this._dragTargetAfter=false;
		this._dragMoved=false;
	},
	removeItem:function(i){
		i=Number(i);
		if(!Number.isInteger(i) || i<0 || i>=this.Constants.MAX_ITEMS)
			return;
		this._finishEditingItem();
		var itemId=this._loadItemName(i);
		var category=this._getItemCategory(itemId);
		if(this.Constants.DELETABLE_CATEGORIES.indexOf(category)===-1 || !document.getElementById('icon'+i))
			return;

		/* Keep current form edits before compacting the save's separate arrays. */
		var scrollX=window.scrollX;
		var scrollY=window.scrollY;
		var deletedRow=this._getRowFromItemNumber(i);
		var rows=Array.from(document.querySelectorAll('.row-items[data-item-index]')).sort(function(a,b){return Number(a.dataset.itemIndex)-Number(b.dataset.itemIndex)});
		this.save();
		var removedHero=this._getHeroSoulKind(itemId);
		if(removedHero){
			var remainingHero=rows.some(function(row){var index=Number(row.dataset.itemIndex);return index!==i && SavegameEditor._getHeroSoulKind(SavegameEditor._loadItemName(index))===removedHero});
			if(!remainingHero){var heroFlags=this.Constants.HERO_SOUL_FLAGS[removedHero];this._writeValueAtHash(heroFlags[0],0);this._writeValueAtHash(heroFlags[1],0);}
		}
		if(itemId==='Obj_WarpDLC' && !rows.some(function(row){var index=Number(row.dataset.itemIndex);return index!==i && SavegameEditor._loadItemName(index)==='Obj_WarpDLC';})){
			this._writeValueAtHash(0xb203afcd,0);
			var warpOffset=this._searchHash(0x51f28649);
			if(warpOffset!==false && [0,1,2].every(function(n){return tempFile.readU32(warpOffset+n*8)===0x51f28649;}))
				for(var w=0;w<3;w++)tempFile.writeF32(warpOffset+4+w*8,0);
			removeTravelMedallionPins();
		}
		if(category==='food')
			this._removeCookingSlot(this._getFoodItemIndex(i));
		if(this._isEquipment(itemId)){
			var modifierIndex=this._getItemModifierIndex(i, category);
			var capacity=this._getModifierCapacity(category);
			var modifierOffsets=[this._getModifierOffset1(category),this._getModifierOffset2(category)];
			for(var m=0; m<modifierOffsets.length; m++){
				for(var j=modifierIndex; j<capacity-1; j++)
					tempFile.writeU32(modifierOffsets[m]+j*8, tempFile.readU32(modifierOffsets[m]+(j+1)*8));
				if(modifierIndex<capacity)
					tempFile.writeU32(modifierOffsets[m]+(capacity-1)*8, 0);
			}
		}

		var count=document.querySelectorAll('.item-number').length;
		var valueOffsets=[this.Offsets.ITEMS_QUANTITY,this.Offsets.ITEMS_EQUIPPED];
		for(var j=i; j<count-1; j++){
			this._writeItemName(j, this._loadItemName(j+1));
			for(var v=0; v<valueOffsets.length; v++){
				if(typeof valueOffsets[v]==='number')
					tempFile.writeU32(valueOffsets[v]+j*8, tempFile.readU32(valueOffsets[v]+(j+1)*8));
			}
		}
		this._writeItemName(count-1, '');
		for(var v=0; v<valueOffsets.length; v++){
			if(typeof valueOffsets[v]==='number')
				tempFile.writeU32(valueOffsets[v]+(count-1)*8, 0);
		}
		deletedRow.remove();
		for(var j=0; j<rows.length; j++){
			var oldIndex=Number(rows[j].dataset.itemIndex);
			if(oldIndex>i)
				this._reindexItemRow(rows[j], oldIndex-1);
		}
		this._refreshShiftedRows(rows);
		if(category==='materials')
			this._refreshMaterialSelectors();
		this._updateBulkButtons();
		this._updatePouchControls();
		this._placeMasterSwordLevel();
		this._updateMasterSwordOption();
		this._updateMasterSwordPreview();
		window.scrollTo(scrollX, scrollY);
	},

	copyItem:function(i){
		i=Number(i);
		if(!Number.isInteger(i) || i<0 || i>=this.Constants.MAX_ITEMS)
			return;
		this._finishEditingItem();
		var itemId=this._loadItemName(i);
		var category=this._getItemCategory(itemId);
		if(itemId==='Weapon_Sword_070' || this.Constants.COPYABLE_CATEGORIES.indexOf(category)===-1 || !document.getElementById('icon'+i))
			return;
		var count=document.querySelectorAll('.item-number').length;
		if(count>=this.Constants.MAX_ITEMS){
			MarcDialogs.alert('物品栏已满，请先删除一个物品。');
			return;
		}
		var isEquipment=this._isEquipment(itemId);
		if(isEquipment && !this._canAddEquipment(itemId)){
			MarcDialogs.alert('该类别的装备栏已满，请先删除一件装备。');
			return;
		}
		var isFood=category==='food';
		var sourceFoodIndex=isFood?this._getFoodItemIndex(i):0;
		if(isFood && this._getCookingArrays().some(function(data){
			return SavegameEditor._getArrayRecordCount(data.offset)<(sourceFoodIndex+2)*data.records;
		})){
			MarcDialogs.alert('料理栏已满或当前存档缺少料理数据。');
			return;
		}

		/* Insert the duplicate directly after the source item and shift everything after it. */
		var newIndex=i+1;
		var scrollX=window.scrollX,scrollY=window.scrollY;
		this.save();
		var valueOffsets=[this.Offsets.ITEMS_QUANTITY,this.Offsets.ITEMS_EQUIPPED];
		for(var j=count-1; j>=newIndex; j--){
			this._writeItemName(j+1, this._loadItemName(j));
			for(var v=0; v<valueOffsets.length; v++){
				if(typeof valueOffsets[v]==='number')
					tempFile.writeU32(valueOffsets[v]+(j+1)*8, tempFile.readU32(valueOffsets[v]+j*8));
			}
		}
		this._writeItemName(newIndex, itemId);
		tempFile.writeU32(this._getItemQuantityOffset(newIndex), tempFile.readU32(this._getItemQuantityOffset(i)));
		if(typeof this.Offsets.ITEMS_EQUIPPED==='number')
			tempFile.writeU32(this.Offsets.ITEMS_EQUIPPED+newIndex*8, 0);
		if(isEquipment){
			var sourceModifierIndex=this._getItemModifierIndex(i, category);
			var capacity=this._getModifierCapacity(category);
			var offsets=[this._getModifierOffset1(category),this._getModifierOffset2(category)];
			for(var m=0; m<offsets.length; m++)
				for(var k=capacity-2; k>=sourceModifierIndex; k--)
					tempFile.writeU32(offsets[m]+(k+1)*8, tempFile.readU32(offsets[m]+k*8));
		}
		if(isFood){
			var arrays=this._getCookingArrays();
			for(var a=0; a<arrays.length; a++){
				var data=arrays[a];
				var slots=Math.floor(this._getArrayRecordCount(data.offset)/data.records);
				for(var slot=slots-2; slot>=sourceFoodIndex; slot--)
					for(var r=0; r<data.records; r++)
						tempFile.writeU32(data.offset+((slot+1)*data.records+r)*8, tempFile.readU32(data.offset+(slot*data.records+r)*8));
			}
		}
		/* Rebuild the rows around the insertion point so shifted modifier and cooking records follow their items. */
		var sourceRow=this._getRowFromItemNumber(i);
		var rows=Array.from(document.querySelectorAll('.row-items[data-item-index]')).sort(function(a,b){return Number(a.dataset.itemIndex)-Number(b.dataset.itemIndex)});
		var shiftedRows=[];
		for(var r=0; r<rows.length; r++){
			var oldIndex=Number(rows[r].dataset.itemIndex);
			if(oldIndex>i){
				this._reindexItemRow(rows[r], oldIndex+1);
				shiftedRows.push(rows[r]);
			}
		}
		var newRow=this._createItemRow(newIndex, category);
		sourceRow.insertAdjacentElement('afterend', newRow);
		this._appendItemModifiers(newIndex);
		this._refreshShiftedRows(shiftedRows);
		this._refreshMaterialSelectors();
		this._updateBulkButtons();
		this._updatePouchControls();
		this._placeMasterSwordLevel();
		this._updateMasterSwordOption();
		this._updateMasterSwordPreview();
		window.scrollTo(scrollX, scrollY);
		newRow.scrollIntoView({block:'nearest', behavior:'smooth'});
	},

	_getNewItemQuantity:function(index,category,itemId){
		if(category==='clothes')
			return 0;
		if(this._isEquipment(itemId))
			return 100;
		var value=1;
		for(var j=index-1;j>=0;j--){
			var id=this._loadItemName(j);
			if(!id || this._getItemCategory(id)!==category || this._isEquipment(id) || this._getItemCategory(id)==='clothes')
				continue;
			value=tempFile.readU32(this._getItemQuantityOffset(j));
			break;
		}
		return Math.min(value,this._getItemMaximumQuantity(itemId));
	},
	addItem:function(){
		this._finishEditingItem();
		var i=0;
		while(document.getElementById('number-item'+i) || document.getElementById('select-item'+i)){
			i++;
		}
		if(i<this.Constants.MAX_ITEMS){
			var itemNameId;
			if(currentTab==='materials'){
				var available=this._getAvailableMaterialIds(-1);
				if(!available.length){
					MarcDialogs.alert('所有材料类型都已存在，无法再添加重复材料。');
					return;
				}
				itemNameId=available[0];
			}else if(currentTab==='other'){
				var availableOther=this._getAvailableOtherIds(-1);
				if(!availableOther.length){MarcDialogs.alert('所有可添加的重要物品已存在。');return;}
				itemNameId=availableOther[0];
			}else if(currentTab==='clothes'){
				var availableClothes=this._getAvailableClothesIds(-1);
				if(!availableClothes.length){MarcDialogs.alert('所有防具套组都已拥有，无法再添加；可使用每行的升级按钮提升等级。');return;}
				itemNameId=availableClothes[0];
			}else if(this._getItemCategory(this.selectItem.value)===currentTab){
				do{this.selectItem.selectedIndex++;}while(this.selectItem.selectedIndex>=0 && this.selectItem.selectedOptions[0].disabled);
				if(this._getItemCategory(this.selectItem.value)!==currentTab || this.selectItem.value==='')
					this.selectItem.value=this.selectItem.categories[currentTab].children[0].value;
			}else{
				this.selectItem.value=this.selectItem.categories[currentTab].children[0].value;
			}
			itemNameId=itemNameId || this.selectItem.value;
			var category=this._getItemCategory(itemNameId);
			if(this._isEquipment(itemNameId) && !this._canAddEquipment(itemNameId)){
				if(category==='bows'){
					/* Arrows share the bow tab but do not consume bow slots. When
					   every bow slot is used, start with an arrow that is not in
					   the save yet instead of blocking the add flow. */
					itemNameId=this._getMissingArrowId();
					if(!itemNameId){
						MarcDialogs.alert('弓装备栏已满；所有箭矢类型都已存在，请直接修改现有箭矢的数量。');
						return;
					}
					category=this._getItemCategory(itemNameId);
				}else{
					MarcDialogs.alert('该类别的装备栏已满，请先删除一件装备。');
					return;
				}
			}
			this._writeItemName(i,itemNameId);
			tempFile.writeU32(this._getItemQuantityOffset(i),this._getNewItemQuantity(i,category,itemNameId));
			if(category==='food')
				this._clearCookingSlot(this._getFoodItemIndex(i));
			if(typeof this.Offsets.ITEMS_EQUIPPED==='number')
				tempFile.writeU32(this.Offsets.ITEMS_EQUIPPED+i*8, 0);
			var row=this._createItemRow(i, category);
			document.getElementById('container-'+this._getItemCategory(itemNameId)).appendChild(row);

			this._appendItemModifiers(i, 0, 0);
			this._refreshMaterialSelectors();
			this._updateBulkButtons();
			this._updatePouchControls();
			this._updateMasterSwordPreview();

			(row.previousElementSibling || row).scrollIntoView({block:'start', behavior:'smooth'});
			this.editItem(i, true);
		}
	},

	_setItemSelectorCategory:function(category,exceptIndex,filterClothesGroups){
		var selector=this.selectItem;
		this._clearAddCategoryFilter();
		this._clearClothesSelectorFilter();
		Object.keys(selector.categories).forEach(function(id){
			var group=selector.categories[id];
			if(!category || id===category)selector.appendChild(group);
			else group.remove();
		});
		if(category){
			/* Also disable cross-category options, so a restored group can never
			   offer an item from another tab while adding. */
			Object.keys(selector.categories).forEach(function(id){
				if(id===category)return;
				Array.from(selector.categories[id].querySelectorAll('option')).forEach(function(option){
					if(!option.disabled){
						option.disabled=true;
						option.dataset.addCategoryFiltered='1';
					}
				});
			});
		}
		if(category==='clothes' && filterClothesGroups)
			this._filterClothesSelectorOptions(exceptIndex);
	},
	_clearAddCategoryFilter:function(){
		if(!this.selectItem)return;
		Array.from(this.selectItem.querySelectorAll('option[data-add-category-filtered]')).forEach(function(option){
			option.disabled=false;
			delete option.dataset.addCategoryFiltered;
		});
	},
	_filterClothesSelectorOptions:function(exceptIndex){
		var keep={};
		this._getAvailableClothesIds(exceptIndex).forEach(function(id){keep[id]=true});
		Array.from(this.selectItem.categories.clothes.children).forEach(function(option){
			if(!keep[option.value] && !option.disabled){
				option.disabled=true;
				option.dataset.clothesFiltered='1';
			}
		});
	},
	_clearClothesSelectorFilter:function(){
		if(!this.selectItem)return;
		Array.from(this.selectItem.querySelectorAll('option[data-clothes-filtered]')).forEach(function(option){
			option.disabled=false;
			delete option.dataset.clothesFiltered;
		});
	},
	editItem:function(i, adding){
		this._finishEditingItem();
		if(this._getItemCategory(this._loadItemName(i))==='materials'){
			this._refreshMaterialSelectors();
			var materialSelect=this._getRowFromItemNumber(i).querySelector('.material-type');
			materialSelect.focus();
			materialSelect.click();
			return;
		}
		this._filterSharedMaterialOptions(i);
		var category=this._getItemCategory(this._loadItemName(i));
		if(category==='other')this._filterSharedOtherOptions(i);
		/* Keep the name dropdown inside the current tab, both while adding and
		   while editing. Reopening a just-added row must not bring back items
		   from other tabs. */
		this._setItemSelectorCategory(['weapons','bows','shields','clothes','food','other'].indexOf(category)!==-1 ? category : null, i, adding);
		currentEditingItem=i;
		this._addingItemIndex=adding?i:null;
		var heroSelector=this._getRowFromItemNumber(i).querySelector('.hero-type');
		if(adding && heroSelector){heroSelector.hidden=true;document.getElementById('item-name'+i).hidden=false;}
		this.selectItem.value=this._loadItemName(i);
		document.getElementById('item-name'+i).innerHTML='';
		document.getElementById('item-name'+i).parentElement.appendChild(this.selectItem);
		this.selectItem.focus();
		this.selectItem.click();
	},
	_finishEditingItem:function(){
		if(currentEditingItem===null || !this.selectItem.parentElement)
			return;
		var i=currentEditingItem;
		var adding=this._addingItemIndex===i;
		var nameId=this.selectItem.value || this._loadItemName(i);
		currentEditingItem=null;
		this._addingItemIndex=null;
		this.selectItem.remove();
		this._setItemSelectorCategory(null);
		this.selectItem.value=nameId;
		this.editItem2(i, nameId, adding);
	},
	editItem2:function(i,nameId,adding){
		var oldId=this._loadItemName(i);
		var oldCat=this._getItemCategory(oldId);
		var newCat=this._getItemCategory(nameId);
		if(nameId!==oldId && (nameId==='Weapon_Sword_071' || nameId==='Weapon_Sword_072')){
			document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
			MarcDialogs.alert('这把剑是游戏内部形态。请选“大师之剑”，然后在首页设置等级。');
			return;
		}
		if(nameId==='Weapon_Sword_070' && nameId!==oldId && this._hasMasterSword()){
			document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
			return;
		}
		if(newCat==='materials' && nameId!==oldId && this._getAvailableMaterialIds(i).indexOf(nameId)===-1){
			document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
			this._refreshMaterialSelectors();
			MarcDialogs.alert('该材料已存在，请选择其他材料类型。');
			return;
		}
		if(newCat==='clothes' && nameId!==oldId){
			var clothesGroup=this._getClothesGroupName(nameId),duplicate=false;
			for(var c=0;c<this.Constants.MAX_ITEMS;c++){
				var otherId=this._loadItemName(c);
				if(!otherId)break;
				if(c!==i && this._getItemCategory(otherId)==='clothes' && this._getClothesGroupName(otherId)===clothesGroup){duplicate=true;break;}
			}
			if(duplicate){
				document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
				MarcDialogs.alert('该套防具已存在，请使用列表中的升级按钮提升等级。');
				return;
			}
		}
		if(newCat==='other' && nameId!==oldId && this._getAvailableOtherIds(i).indexOf(nameId)===-1){
			var heroSelector=this._getRowFromItemNumber(i).querySelector('.hero-type');
			if(heroSelector)heroSelector.value=oldId;
			document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
			MarcDialogs.alert('该重要物品或同一英杰的其他版本已存在。');return;
		}
		if(this._isEquipment(nameId) && (newCat!==oldCat || !this._isEquipment(oldId)) && !this._canAddEquipment(nameId, i)){
			document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(oldId);
			MarcDialogs.alert('该类别的装备栏已满，请先删除一件装备。');
			return;
		}
		var valueInput=document.getElementById('number-item'+i);
		var oldRawValue=valueInput ? this._getItemRawValueFromDoc(i,oldId) : null;

		if(oldCat!==newCat){
			var row=this._getItemRow(i);
			row.parentElement.removeChild(row);
			document.getElementById('container-'+newCat).appendChild(row);
			showTab(newCat);
			(row.previousElementSibling || row).scrollIntoView({block:'start', behavior:'smooth'});
		}
		this._writeItemName(i, nameId);
		var heroKind=this._getHeroSoulKind(nameId);
		if(heroKind && (nameId!==oldId || adding)){
			var heroFlags=this.Constants.HERO_SOUL_FLAGS[heroKind];
			this._writeValueAtHash(heroFlags[0],1);
			this._writeValueAtHash(heroFlags[1],nameId.indexOf('Obj_DLC_')===0?1:0);
		}
		document.getElementById('item-name'+i).innerHTML=this._getItemTranslation(nameId);
		BOTW_Icons.setIcon(document.getElementById('icon'+i), nameId);
		this._updateItemPower(i);
		if(valueInput)this._configureItemValueInput(valueInput,nameId,oldRawValue);
		if(oldCat!==newCat || this._isEquipment(oldId)!==this._isEquipment(nameId)){
			this._getRowFromItemNumber(i).children[2].innerHTML='';
			this._appendItemModifiers(i, 0, 0);
		}
		this._updateMaterialSelector(i);
		this._updateHeroSelector(i);
		this._refreshMaterialSelectors();
		this._updateBulkButtons();
		this._renderFoodIngredients(i);
		this._updateItemDeleteButton(i);
		this._refreshEquipControls();
		this._placeMasterSwordLevel();
		this._updateMasterSwordOption();
		this._updatePouchControls();
		this._updateMasterSwordPreview();
	},
	_parseClothesName:function(name){
		var stars=(name.match(/★/g)||[]).length;
		var group=name.replace(/★/g,'').replace(/\s+/g,' ').replace(/\s+\[/g,' [').trim();
		return {group:group,stars:stars};
	},
	_getClothesGroups:function(){
		if(this._clothesGroups)return this._clothesGroups;
		var self=this;
		var catalog=BOTW_Data.Translations.find(function(group){return group.id==='clothes'}).items;
		var groups={};
		Object.keys(catalog).forEach(function(id){
			var parsed=self._parseClothesName(catalog[id]);
			(groups[parsed.group]=groups[parsed.group]||[]).push({id:id,stars:parsed.stars});
		});
		Object.keys(groups).forEach(function(name){
			groups[name].sort(function(a,b){return a.stars-b.stars || (a.id<b.id?-1:1)});
		});
		return this._clothesGroups=groups;
	},
	_getClothesGroupName:function(itemId){
		var group=BOTW_Data.Translations.find(function(entry){return entry.id==='clothes'});
		var name=group && group.items[itemId];
		return name?this._parseClothesName(name).group:itemId;
	},
	_getClothesUpgradeId:function(itemId){
		var groups=this._getClothesGroups();
		var chain=groups[this._getClothesGroupName(itemId)];
		if(!chain)return null;
		var current=null;
		for(var i=0;i<chain.length;i++)
			if(chain[i].id===itemId){current=chain[i];break;}
		if(!current)return null;
		var top=chain[chain.length-1];
		return top.stars>current.stars?top.id:null;
	},
	_getNextClothesUpgradeId:function(itemId){
		var chain=this._getClothesGroups()[this._getClothesGroupName(itemId)];
		if(!chain)return null;
		for(var i=0;i<chain.length;i++)
			if(chain[i].id===itemId)return i+1<chain.length?chain[i+1].id:null;
		return null;
	},
	_getClothesStars:function(itemId){
		var group=BOTW_Data.Translations.find(function(entry){return entry.id==='clothes'});
		var name=group && group.items[itemId];
		return name?this._parseClothesName(name).stars:0;
	},
	_getAvailableClothesIds:function(exceptIndex){
		var groups=this._getClothesGroups();
		var used={};
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);
			if(!id)break;
			if(i!==exceptIndex && this._getItemCategory(id)==='clothes')
				used[this._getClothesGroupName(id)]=true;
		}
		return Object.keys(groups).filter(function(name){return !used[name]}).map(function(name){return groups[name][0].id});
	},
	_compactItemRecord:function(index,count){
		var offsets=[this.Offsets.ITEMS_QUANTITY,this.Offsets.ITEMS_EQUIPPED];
		for(var j=index;j<count-1;j++){
			this._writeItemName(j,this._loadItemName(j+1));
			for(var v=0;v<offsets.length;v++)
				if(typeof offsets[v]==='number')
					tempFile.writeU32(offsets[v]+j*8,tempFile.readU32(offsets[v]+(j+1)*8));
		}
		this._writeItemName(count-1,'');
		for(var v=0;v<offsets.length;v++)
			if(typeof offsets[v]==='number')
				tempFile.writeU32(offsets[v]+(count-1)*8,0);
	},
	_dedupeClothes:function(){
		var count=0;
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			if(!this._loadItemName(i))break;
			count++;
		}
		var keep={},remove=[];
		for(var i=0;i<count;i++){
			var id=this._loadItemName(i);
			if(this._getItemCategory(id)!=='clothes')continue;
			var groupName=this._getClothesGroupName(id),stars=this._getClothesStars(id);
			if(!keep[groupName])
				keep[groupName]={index:i,stars:stars};
			else if(stars>keep[groupName].stars){
				remove.push(keep[groupName].index);
				keep[groupName]={index:i,stars:stars};
			}else{
				remove.push(i);
			}
		}
		remove.sort(function(a,b){return b-a});
		for(var r=0;r<remove.length;r++)
			this._compactItemRecord(remove[r],count--);
	},
	_addAllClothes:function(usedGroups){
		var groups=this._getClothesGroups();
		var candidates=[];
		Object.keys(groups).forEach(function(name){
			if(!usedGroups[name])
				candidates.push(groups[name][0].id);
		});
		return candidates;
	},
	upgradeClothes:function(i){
		i=Number(i);
		if(!Number.isInteger(i))return;
		this._finishEditingItem();
		var itemId=this._loadItemName(i);
		if(this._getItemCategory(itemId)!=='clothes')return;
		var target=this._getNextClothesUpgradeId(itemId);
		if(!target)return;
		this.save();
		this._writeItemName(i,target);
		var name=document.getElementById('item-name'+i);
		if(name)name.innerHTML=this._getItemTranslation(target);
		var icon=document.getElementById('icon'+i);
		if(icon)BOTW_Icons.setIcon(icon,target,tempFile.readU32(this._getItemQuantityOffset(i)));
		this._updateItemDeleteButton(i);
	},
	upgradeAllClothes:function(){
		this._finishEditingItem();
		var upgrades=[];
		var skipped=0;
		var total=document.querySelectorAll('.item-number').length;
		for(var i=0;i<total;i++){
			var id=this._loadItemName(i);
			if(this._getItemCategory(id)!=='clothes')continue;
			var target=this._getClothesUpgradeId(id);
			if(target)upgrades.push({index:i,from:id,to:target});
			else skipped++;
		}
		if(!upgrades.length){
			MarcDialogs.alert('没有可继续升级的防具。');
			return;
		}
		this.save();
		for(var j=0;j<upgrades.length;j++)
			this._writeItemName(upgrades[j].index,upgrades[j].to);
		this._loadItems();
		MarcDialogs.alert('已升级 '+upgrades.length+' 件防具，'+skipped+' 件无法继续升级，已跳过。');
	},
	setAllMaterialQuantities:function(){
		this._finishEditingItem();
		var field=document.getElementById('number-materials-bulk');
		var requested=parseInt(field.value,10);
		if(!isFinite(requested) || requested<0){
			MarcDialogs.alert('请输入 0 到 999 之间的材料数量。');
			field.focus();
			return;
		}
		var capped=requested>999;
		requested=Math.min(999,requested);
		this.save();
		var count=0,adjusted=0;
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var id=this._loadItemName(i);
			if(!id)break;
			if(this._getItemCategory(id)!=='materials')continue;
			var max=this._getItemMaximumQuantity(id);
			var value=Math.min(requested,max);
			if(value!==requested)adjusted++;
			tempFile.writeU32(this._getItemQuantityOffset(i),value);
			var input=document.getElementById('number-item'+i);
			if(input){input.maxValue=max;input.value=String(value);}
			count++;
		}
		field.value=String(requested);
		if(!count){
			MarcDialogs.alert('材料栏中没有材料，请先添加材料。');
			return;
		}
		var message='已设置 '+count+' 种已有材料的数量为 '+requested+'。';
		if(adjusted)message+='其中 '+adjusted+' 种受存档上限限制。';
		if(capped)message+='输入超过单种上限，已按 999 写入。';
		MarcDialogs.alert(message);
	},
	unlockAllQuests:function(kind){
		var self=this;
		var categories={
			main:{label:'主剧情挑战',names:BOTW_QUESTS.MAIN},
			shrine:{label:'神庙挑战',names:BOTW_QUESTS.SHRINE},
			side:{label:'迷你挑战',names:BOTW_QUESTS.SIDE}
		};
		// 未识别的入口不能默认改写其他分类。
		if(!Object.prototype.hasOwnProperty.call(categories,kind)){
			console.warn('未知挑战类型',kind);
			return;
		}
		var category=categories[kind];
		var apply=function(){
			var result=self._unlockRecords(category.names,3,self._hashOffsetMap());
			self._reportUnlock(category.label,'项',result);
		};
		// 确认之前不修改主线，取消时保留原进度。
		if(kind==='main')
			MarcDialogs.confirm('解锁全部主剧情挑战会将主线标记为已完成，可能影响后续剧情。请先备份存档。是否继续？',apply);
		else
			apply();
	},
	unlockAllMemories:function(){
		var offsets=this._hashOffsetMap();
		var result=this._unlockRecords(BOTW_QUESTS.MEMORIES,1,offsets);
		// 保留相册解锁与第 13 张照片修复，照片不计入回忆段数。
		var names=['IsRepair_MemoryPhoto_013'];
		for(var i=0;i<=13;i++)
			names.push('IsGet_MemoryPhoto_'+('000'+i).slice(-3));
		var photos=this._unlockRecords(names,1,offsets);
		this._reportUnlock('回忆','段',result,photos);
	},
	_reportUnlock:function(label,unit,result,photos){
		// 仅统计存档中可用的条目，区分已有进度和本次新增。
		console.info('批量解锁',label,result,photos);
		var message='已解锁 '+result.present+' '+unit+label+'，本次新增 '+result.changed+' '+unit+'。';
		if(result.missing)message+='存档缺少 '+result.missing+' '+unit+'记录，已跳过。';
		if(photos)message+='已解锁 '+photos.present+' 项相册记录。';
		MarcDialogs.alert(message);
	},

	_updateBulkButtons:function(){
		['clothes','materials'].forEach(function(category){
			var field=document.getElementById('add-all-'+category);
			if(field)field.textContent=document.getElementById('container-'+category).children.length?'添加所有其他物品':'添加所有'+(category==='clothes'?'防具':'材料');
		});
	},
	addAllItems:function(category){
		if(category!=='clothes' && category!=='materials')return;
		this._finishEditingItem();
		var used={};
		var usedGroups={};
		var count=0;
		var total=document.querySelectorAll('.item-number').length;
		for(var i=0;i<total;i++){
			var id=this._loadItemName(i);
			if(this._getItemCategory(id)!==category)continue;
			if(category==='materials')used[this._getMaterialTypeKey(id)]=true;
			else usedGroups[this._getClothesGroupName(id)]=true;
			count++;
		}
		var candidates=category==='materials'?this._getAvailableMaterialIds(-1):this._addAllClothes(usedGroups);
		var limit=category==='clothes'?100:160;
		var capacity=Math.max(0,Math.min(limit-count,this.Constants.MAX_ITEMS-total));
		var selected=candidates.slice(0,capacity);
		if(selected.length){
			this.save();
			var fragment=document.createDocumentFragment();
			for(var j=0;j<selected.length;j++){
				var index=total+j;
				this._writeItemName(index,selected[j]);
				tempFile.writeU32(this._getItemQuantityOffset(index),category==='clothes'?0:1);
				if(typeof this.Offsets.ITEMS_EQUIPPED==='number')tempFile.writeU32(this.Offsets.ITEMS_EQUIPPED+index*8,0);
				fragment.appendChild(this._createItemRow(index,category));
			}
			document.getElementById('container-'+category).appendChild(fragment);
			this._refreshMaterialSelectors();this._updateBulkButtons();BOTW_Icons.startLoadingIcons();
		}
		MarcDialogs.alert('已添加 '+selected.length+' 件。'+(selected.length<candidates.length?'背包容量已满，仍有 '+(candidates.length-selected.length)+' 种未添加。':''));
	},

	filterItems:function(category){
	},

	_getModifierOffset1:function(type){
		if(type==='bows')
			return this.Offsets.FLAGS_BOW;
		else if(type==='shields')
			return this.Offsets.FLAGS_SHIELD;
		else
			return this.Offsets.FLAGS_WEAPON;
	},
	_getModifierOffset2:function(type){
		if(type==='bows')
			return this.Offsets.FLAGSV_BOW;
		else if(type==='shields')
			return this.Offsets.FLAGSV_SHIELD;
		else
			return this.Offsets.FLAGSV_WEAPON;
	},

	editModifier2:function(type,i,modifier,val){
		var index=this._getItemModifierIndex(i, type);
		if(index<this._getModifierCapacity(type)){
			tempFile.writeU32(this._getModifierOffset1(type)+index*0x08, modifier);
			tempFile.writeU32(this._getModifierOffset2(type)+index*0x08, val);
			this._rememberModifierValue(type, modifier);
		}
	},

	setHorseName:function(i,val){
		if(i<5)
			this._writeString64(this.Offsets.HORSE_NAMES, val, i);
	},
	setHorseSaddle:function(i,val){
		if(i<5)
			this._writeString64(this.Offsets.HORSE_SADDLES, val, i);
	},
	setHorseReins:function(i,val){
		if(i<5)
			this._writeString64(this.Offsets.HORSE_REINS, val, i);
	},
	setHorseType:function(i,val){
		if(i<6){
			this._writeString64(this.Offsets.HORSE_TYPES, val, i);
			/* fix mane */
			this._writeString64(this.Offsets.HORSE_MANES, (val==='GameRomHorse00L'?'Horse_Link_Mane_00L':'Horse_Link_Mane'), i);
			this._updateHorseRows();
		}
	},
	_getHorseCount:function(){
		var count=0;
		for(var i=0;i<5;i++)
			if(this._readString64(this.Offsets.HORSE_TYPES,i))count++;
		return count;
	},
	_getHorsePositionOffset:function(){
		if(typeof this.Offsets.HORSE_POS==='number')return this.Offsets.HORSE_POS;
		if(typeof this.Offsets.HORSE_POSITION==='number')return this.Offsets.HORSE_POSITION;
		return null;
	},
	_getHorsePosition:function(){
		var offset=this._getHorsePositionOffset();
		if(offset===null)return null;
		var position=[tempFile.readF32(offset),tempFile.readF32(offset+8),tempFile.readF32(offset+16)];
		return position.every(Number.isFinite)?position:null;
	},
	_writeHorsePosition:function(x,y,z){
		[this.Offsets.HORSE_POS,this.Offsets.HORSE_POSITION].forEach(function(offset){
			if(typeof offset!=='number')return;
			tempFile.writeF32(offset,x);tempFile.writeF32(offset+8,y);tempFile.writeF32(offset+16,z);
		});
		setValue('pos-x-horse',x);setValue('pos-y-horse',y);setValue('pos-z-horse',z);
	},
	_getActiveHorseIndex:function(){
		var active=typeof this.Offsets.HORSE_ACTIVE_INDEX==='number'?tempFile.readU32(this.Offsets.HORSE_ACTIVE_INDEX):0;
		if(active<5 && this._readString64(this.Offsets.HORSE_TYPES,active))return active;
		for(var i=0;i<5;i++)
			if(this._readString64(this.Offsets.HORSE_TYPES,i))return i;
		return -1;
	},
	_setActiveHorse:function(i){
		if(i<0 || i>4 || !this._readString64(this.Offsets.HORSE_TYPES,i))return false;
		if(typeof this.Offsets.HORSE_ACTIVE_INDEX==='number')tempFile.writeU32(this.Offsets.HORSE_ACTIVE_INDEX,i);
		this._updateHorseRows();
		return true;
	},
	_updateHorseRows:function(){
		var count=this._getHorseCount(),active=this._getActiveHorseIndex(),available=typeof this.Offsets.HORSE_TYPES==='number';
		for(var i=0;i<6;i++){
			var type=available?this._readString64(this.Offsets.HORSE_TYPES,i):'';
			var row=document.getElementById('row-horse'+i);
			if(row){
				row.style.visibility=type?'visible':'hidden';
				row.classList.toggle('active-horse',i===active && !!type);
			}
			var mapButton=document.getElementById('horse-map-'+i);
			if(mapButton)mapButton.hidden=!type;
		}
		var summary=document.getElementById('horse-summary');
		if(summary)summary.textContent=available?'当前存档已有 '+count+' 匹马（最多 5 匹）':'当前存档缺少马匹数据';
		var addButton=document.getElementById('add-horse-button');
		if(addButton){
			addButton.disabled=!available||count>=5;
			addButton.title=!available?'当前存档缺少马匹数据':(count>=5?'马匹栏已满（最多 5 匹）':'添加一匹新马');
		}
	},
	addHorse:function(){
		this._finishEditingItem();
		if(typeof this.Offsets.HORSE_TYPES!=='number'){MarcDialogs.alert('当前存档缺少马匹数据，无法添加。');return;}
		var index=-1;
		for(var i=0;i<5;i++)
			if(!this._readString64(this.Offsets.HORSE_TYPES,i)){index=i;break;}
		if(index<0){MarcDialogs.alert('马匹栏已满，最多只能拥有 5 匹马。');return;}
		var name='Horse '+(index+1);
		this._writeString64(this.Offsets.HORSE_TYPES,'GameRomHorse00',index);
		this._writeString64(this.Offsets.HORSE_MANES,'Horse_Link_Mane',index);
		this._writeString64(this.Offsets.HORSE_NAMES,name,index);
		this._writeString64(this.Offsets.HORSE_SADDLES,'GameRomHorseSaddle_00',index);
		this._writeString64(this.Offsets.HORSE_REINS,'GameRomHorseReins_00',index);
		if(typeof this.Offsets.HORSE_BONDS==='number')tempFile.writeF32(this.Offsets.HORSE_BONDS+index*8,0);
		setValue('horse'+index+'-type','GameRomHorse00');
		setValue('horse'+index+'-name',name);
		setValue('horse'+index+'-saddles','GameRomHorseSaddle_00');
		setValue('horse'+index+'-reins','GameRomHorseReins_00');
		if(typeof this.Offsets.HORSE_ACTIVE_INDEX==='number' && !this._readString64(this.Offsets.HORSE_TYPES,tempFile.readU32(this.Offsets.HORSE_ACTIVE_INDEX)))
			tempFile.writeU32(this.Offsets.HORSE_ACTIVE_INDEX,index);
		this._updateHorseRows();
	},
	editHorseOnMap:function(i){
		this._finishEditingItem();
		i=Number(i);
		if(!Number.isInteger(i))i=this._getActiveHorseIndex();
		if(i<0 || i>4 || !this._readString64(this.Offsets.HORSE_TYPES,i)){
			MarcDialogs.alert('请先添加或选择一匹马。');
			return;
		}
		this._setActiveHorse(i);
		showTab('map');
		if(window.BOTWMap && BOTWMap.openHorse)BOTWMap.openHorse(i);
	},

	_arrayToSelectOpts:function(arr){
		var arr2=[];
		for(var i=0; i<arr.length; i++){
			var name=BOTW_Data.Translations[6].items[arr[i]] || arr[i];
			arr2.push({name:name, value:arr[i]});
		}
		return arr2;
	},

	changeEndianess:function(){
		// Save item data in clipboard
		// 在剪贴板中保存项目数据
		BOTW_Clipboard.fillClipboardWithItems();

		var tempFileByteSwapped=new MarcFile(tempFile.fileSize);
		tempFileByteSwapped.fileType=tempFile.fileType;
		tempFileByteSwapped.fileName=tempFile.fileName;
		tempFileByteSwapped.littleEndian=!tempFile.littleEndian;
		for(var i=0; i<tempFile.fileSize; i+=4){
			tempFileByteSwapped.writeU32(i, tempFile.readU32(i));
		}
		tempFile=tempFileByteSwapped;
		this.checkValidSavegame();

		// reload save to apply changes
		// 重新加载保存以应用更改
		this.load();
		// after changing endianess and reloading save, items get corrupted and all of them go to the other tab
		// 更改字节顺序并重新加载保存后，项目被损坏，所有项目都转到另一个选项卡
		empty('container-other');
		// overwrite corrupted items with the ones in the clipboard
		// 用剪贴板中的项目覆盖损坏的项目
		BOTW_Clipboard.overwriteItemsWithClipboard();

	},

	/* check if savegame is valid */
	/* 检查游戏存档是否有效 */
	_checkValidSavegameByConsole:function(switchMode){
		var CONSOLE=switchMode?'Switch':'Wii U';
		tempFile.littleEndian=switchMode;
		for(var i=0; i<this.Constants.FILESIZE.length; i++){
			var versionHash=tempFile.readU32(0);

			if(tempFile.fileSize===this.Constants.FILESIZE[i] && versionHash===this.Constants.HEADER[i] && tempFile.readU32(4)===0xffffffff){
				this._getOffsets(i);
				setValue('version', this.Constants.VERSION[i]+' ('+CONSOLE+')');
				return true;
			}else if((tempFile.fileSize>=896976 && tempFile.fileSize<=1500000) && versionHash===this.Constants.HEADER[i] && tempFile.readU32(4)===0xffffffff){ /* check for mods, filesizes vary */
				this._getOffsets(i);
				setValue('version', this.Constants.VERSION[i]+'<small>mod</small> ('+CONSOLE+')');
				return true;
			}
		}

		return false
	},
	checkValidSavegame:function(){
		return this._checkValidSavegameByConsole(false) || this._checkValidSavegameByConsole(true);
	},


	preload:function(){
		Object.keys(this.Constants.RUNES).forEach(function(rune){
			document.getElementById('rune-'+rune).addEventListener('change', function(){SavegameEditor._changeRune(rune)});
		});
		var playtimeInput=document.getElementById('number-playtime');
		playtimeInput.addEventListener('input', function(){this.dataset.dirty='1';});
		playtimeInput.addEventListener('change', function(){this.dataset.dirty='1';});
		var self=this;
		document.getElementById('select-master-sword-level').addEventListener('change', function(){
			if(['30','40','50','60'].indexOf(this.value)>=0){
				var custom=this.querySelector('option[data-custom]');
				if(custom)custom.remove();
				this.dataset.dirty='1';self._updateEquipmentPowers();self._updateMasterSwordPreview();
			}
		}, false);
		Object.keys(this.Constants.POUCH_LIMITS).forEach(function(category){
			document.getElementById('select-pouch-'+category).addEventListener('change', function(){self._onPouchChange(category)}, false);
		});
		this._initItemDragging();
		this.selectItem=document.createElement('select');
		this.selectItem.addEventListener('blur', function(){
			SavegameEditor._finishEditingItem();
		}, false);

		setNumericRange('rupees', 0, 999999);
		setNumericRange('mons', 0, 999999);
		setNumericRange('relic-gerudo', 0, 99);
		setNumericRange('relic-goron', 0, 99);
		setNumericRange('relic-rito', 0, 99);

		/* prepare edit item selector */
		/* 准备编辑项选择器 */
		this.selectItem.categories={};
		for(var i=0; i<BOTW_Data.Translations.length; i++){
			var optGroup=document.createElement('optgroup');
			optGroup.label=BOTW_Data.Translations[i].id;

			for(var item in BOTW_Data.Translations[i].items){
				var opt=document.createElement('option');
				opt.value=item;
				opt.group=BOTW_Data.Translations[i].id;
				if(item==='Weapon_Sword_071' || item==='Weapon_Sword_072')opt.disabled=true;
				opt.innerHTML=BOTW_Data.Translations[i].items[item];
				optGroup.appendChild(opt);
			}
			this.selectItem.appendChild(optGroup);
			this.selectItem.categories[BOTW_Data.Translations[i].id]=optGroup;
		}
		this.selectItem.value='Armor_180_Lower';

		/* map position selectors */
		/* 地图位置选择器 */
		select(
			'pos-maptype',
			[
				'?',
				{value:'MainField',name:'MainField'},
				{value:'MainFieldDungeon',name:'MainFieldDungeon'}
			],
			function(){
				if(this.value==='MainField'){
					setValue('pos-map','A-1');
				}else if(this.value==='MainFieldDungeon'){
					setValue('pos-map','RemainsElectric');
					fixDungeonCoordinates();
				}
			}
		);

		var maps=['?'];
		for(var i=0; i<10; i++){
			for(var j=0; j<8; j++){
				var map=(String.fromCharCode(65+i))+'-'+(j+1);
				maps.push({value:map,name:map});
			}
		}
		for(var i=0; i<120; i++){
			var map='Dungeon'
			if(i<100)
				map+='0';
			if(i<10)
				map+='0';
			map+=i;
			maps.push({value:map,name:map});
		}
		maps.push({value:'RemainsElectric',name:'RemainsElectric'});
		maps.push({value:'RemainsFire',name:'RemainsFire'});
		maps.push({value:'RemainsWater',name:'RemainsWater'});
		maps.push({value:'RemainsWind',name:'RemainsWind'});
		select('pos-map', maps, function(){
			if(/^.-\d$/.test(this.value)){
				setValue('pos-maptype','MainField');
			}else if(/^Remains/.test(this.value)){
				setValue('pos-maptype','MainFieldDungeon');
				fixDungeonCoordinates();
			}else if(/^Dungeon/.test(this.value)){
				setValue('pos-maptype','MainFieldDungeon');
			}
		});


		/* horses */
		/* 马匹 */
		for(var i=0; i<6; i++){
			if(i<5){
				get('input-horse'+i+'-name').horseIndex=i;
				get('input-horse'+i+'-name').addEventListener('change', function(){SavegameEditor.setHorseName(this.horseIndex, this.value)}, false);
				get('select-horse'+i+'-saddles').horseIndex=i;
				get('select-horse'+i+'-saddles').addEventListener('change', function(){SavegameEditor.setHorseSaddle(this.horseIndex, this.value)}, false);
				get('select-horse'+i+'-reins').horseIndex=i;
				get('select-horse'+i+'-reins').addEventListener('change', function(){SavegameEditor.setHorseReins(this.horseIndex, this.value)}, false);
			}
			get('select-horse'+i+'-type').horseIndex=i;
			get('select-horse'+i+'-type').addEventListener('change', function(){SavegameEditor.setHorseType(this.horseIndex, this.value)}, false);

			select('horse'+i+'-saddles', this._arrayToSelectOpts(BOTW_Data.HORSE_SADDLES));
			select('horse'+i+'-reins', this._arrayToSelectOpts(BOTW_Data.HORSE_REINS));
			select('horse'+i+'-type', this._arrayToSelectOpts(i===5?BOTW_Data.HORSE_TYPES.concat(BOTW_Data.HORSE_TYPES_UNTAMMED):BOTW_Data.HORSE_TYPES));
		}



		MarcTooltips.add('.tab-button',{className:'dark',fixed:true});
		MarcTooltips.add('.nav-actions .button',{className:'dark',fixed:true});
	},

	_timeToString:function(timeVal){
		var seconds=timeVal%60;
		if(seconds<10)seconds='0'+seconds;
		var minutes=parseInt(timeVal/60)%60;
		if(minutes<10)minutes='0'+minutes;
		return parseInt(timeVal/3600)+':'+minutes+':'+seconds;
	},
	_parseTimeString:function(value){
		var parts=String(value||'').trim().split(':').map(function(part){return Number(part);});
		if(!parts.length || parts.some(function(part){return !Number.isFinite(part) || part<0;}))
			return null;
		var seconds=0;
		for(var i=0;i<parts.length;i++)seconds=seconds*60+parts[i];
		return Math.min(0xffffffff,Math.floor(seconds));
	},

	_loadItems:function(){
		var categories=['weapons','bows','shields','clothes','materials','food','other'];
		for(var c=0; c<categories.length; c++)
			empty('container-'+categories[c]);
		this._dedupeClothes();
		this._collectModifierOptions();
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemId=this._loadItemName(i);
			if(itemId==='')
				break;
			var category=this._getItemCategory(itemId);
			document.getElementById('container-'+category).appendChild(this._createItemRow(i, category));
			this._appendItemModifiers(i);
		}
		this._refreshMaterialSelectors();
		this._updateBulkButtons();
		this._placeMasterSwordLevel();
		this._updateMasterSwordOption();
		BOTW_Icons.startLoadingIcons();
	},

	/* Load data from the savegame file */
	/* 从存档文件加载数据 */
	load:function(){
		currentEditingItem=null;
		this._addingItemIndex=null;
		this.selectItem.remove();
		this._setItemSelectorCategory(null);
		tempFile.fileName='game_data.sav';
		this._loadEquipmentSettings();
		this._loadRunes();
		this._loadLocationRows('towers');
		this._loadLocationRows('shrines');
		this._initCookCalculator();
		var foodPresets=document.getElementById('select-food-preset');
		if(!foodPresets.options.length){
			var groups={};
			BOTW_FOOD_PRESETS.forEach(function(preset,i){
				var group=groups[preset.group];
				if(!group){group=document.createElement('optgroup');group.label=preset.group;groups[preset.group]=group;foodPresets.appendChild(group);}
				group.appendChild(new Option(preset.name,String(i)));
			});
			this.renderFoodPresetPreview();
		}


		/* prepare editor */
		/* 准备编辑器 */
		this._resolveHealthOffsets();
		setValue('rupees', tempFile.readU32(this.Offsets.RUPEES));
		setValue('mons', tempFile.readU32(this.Offsets.MONS));
		var maxHearts=typeof this.Offsets.MAX_HEARTS==='number'?tempFile.readU32(this.Offsets.MAX_HEARTS):NaN;
		if(isFinite(maxHearts) && maxHearts>0)setValue('max-hearts', maxHearts);
		if(typeof this.Offsets.MAX_STAMINA==='number')setValue('max-stamina', tempFile.readU32(this.Offsets.MAX_STAMINA));

		var currentHeartsRow=document.getElementById('row-current-hearts');
		var currentHeartsField=document.getElementById('number-current-hearts');
		if(typeof this.Offsets.CURRENT_HEARTS==='number'){
			var currentHearts=tempFile.readU32(this.Offsets.CURRENT_HEARTS);
			if(isFinite(maxHearts) && maxHearts>0){
				currentHearts=Math.min(currentHearts,maxHearts);
				currentHeartsField.max=String(maxHearts/4);
			}else{
				currentHeartsField.removeAttribute('max');
			}
			currentHeartsField.value=String(currentHearts/4);
			currentHeartsRow.style.display='flex';
		}else{
			currentHeartsRow.style.display='none';
		}
		var currentStaminaRow=document.getElementById('row-current-stamina');
		var currentStaminaField=document.getElementById('number-current-stamina');
		if(typeof this.Offsets.STAMINA_CURRENT==='number'){
			var maxStaminaValue=typeof this.Offsets.MAX_STAMINA==='number'?tempFile.readF32(this.Offsets.MAX_STAMINA):NaN;
			var currentStamina=Math.max(0,tempFile.readF32(this.Offsets.STAMINA_CURRENT));
			if(isFinite(maxStaminaValue) && maxStaminaValue>0){
				currentStamina=Math.min(currentStamina,maxStaminaValue);
				currentStaminaField.max=String(maxStaminaValue/1000);
			}else{
				currentStaminaField.removeAttribute('max');
			}
			currentStaminaField.value=String(Math.round(currentStamina)/1000);
			currentStaminaRow.style.display='flex';
		}else{
			currentStaminaRow.style.display='none';
		}
		document.getElementById('select-max-hearts').onchange=function(){
			currentHeartsField.max=String(Number(this.value)/4);
		};
		var editor=this;
		document.getElementById('select-max-stamina').onchange=function(){
			currentStaminaField.max=String(editor._staminaBitsToValue(this.value)/1000);
		};

		setValue('relic-gerudo', tempFile.readU32(this.Offsets.RELIC_GERUDO));
		setValue('relic-goron', tempFile.readU32(this.Offsets.RELIC_GORON));
		setValue('relic-rito', tempFile.readU32(this.Offsets.RELIC_RITO));
		this._loadChampionCooldowns();

		setValue('koroks', tempFile.readU32(this.Offsets.KOROK_SEED_COUNTER));
		setValue('defeated-hinox', tempFile.readU32(this.Offsets.DEFEATED_HINOX_COUNTER));
		setValue('defeated-talus', tempFile.readU32(this.Offsets.DEFEATED_TALUS_COUNTER));
		setValue('defeated-molduga', tempFile.readU32(this.Offsets.DEFEATED_MOLDUGA_COUNTER));
		setValue('playtime',this._timeToString(tempFile.readU32(this.Offsets.PLAYTIME)));
		document.getElementById('number-playtime').dataset.dirty='0';

		var footprintAvailable=typeof this.Offsets.FIRST_TOUCHDOWN==='number';
		var footprintField=document.getElementById('checkbox-footprint-mode');
		footprintField.disabled=!footprintAvailable;
		footprintField.checked=footprintAvailable && !!tempFile.readU32(this.Offsets.FIRST_TOUCHDOWN);
		document.getElementById('row-footprint-mode').style.display=footprintAvailable?'flex':'none';

		/* motorcycle */
		/* 摩托车 */
		document.getElementById('checkbox-motorcycle').checked=!!tempFile.readU32(this.Offsets.MOTORCYCLE);
		if(this.Offsets.MOTORCYCLE){
			document.getElementById('row-motorcycle').style.display='flex';
		}else{
			document.getElementById('row-motorcycle').style.display='none';
		}


		/* coordinates */
		/*坐标*/
		setValue('pos-x', tempFile.readF32(this.Offsets.PLAYER_POSITION));
		setValue('pos-y', tempFile.readF32(this.Offsets.PLAYER_POSITION+8));
		setValue('pos-z', tempFile.readF32(this.Offsets.PLAYER_POSITION+16));

		var map=this._readString(this.Offsets.MAP);
		var mapType=this._readString(this.Offsets.MAPTYPE);
		getField('pos-map').children[0].value=map;
		getField('pos-map').children[0].innerHTML='* '+map+' *';
		getField('pos-maptype').children[0].value=mapType;
		getField('pos-maptype').children[0].innerHTML='* '+mapType+' *';
		setValue('pos-map',map)
		setValue('pos-maptype',mapType)

		var horsePosition=this._getHorsePosition();
		if(horsePosition){
			setValue('pos-x-horse',horsePosition[0]);
			setValue('pos-y-horse',horsePosition[1]);
			setValue('pos-z-horse',horsePosition[2]);
		}else{
			setValue('pos-x-horse',0);
			setValue('pos-y-horse',0);
			setValue('pos-z-horse',0);
		}


		/* map pins */
		/* 地图图钉 */
		loadMapPins();
		loadScalingScore();
		document.getElementById("select-lynel-mode").value="auto";


		this._loadItems();
		this._updatePouchControls();
		this._updateMasterSwordPreview();

		/* horses */
		/* 马匹 */
		for(var i=0; i<6; i++){
			if(i<5){
				setValue('horse'+i+'-name',this._readString64(this.Offsets.HORSE_NAMES, i));
				setValue('horse'+i+'-saddles',this._readString64(this.Offsets.HORSE_SADDLES, i));
				setValue('horse'+i+'-reins',this._readString64(this.Offsets.HORSE_REINS, i));
			}
			var horseType=this._readString64(this.Offsets.HORSE_TYPES, i);
			if(horseType){
				setValue('horse'+i+'-type',horseType);
				get('row-horse'+i).style.visibility='visible';
			}else{
				get('row-horse'+i).style.visibility='hidden';
			}
		}
		this._updateHorseRows();

		showTab('home');
	},

	/* save function */
	/* 保存函数 */
	save:function(){
		this._saveEquipmentSettings();
		this._saveRunes();
		this._saveLocationRows('towers');
		this._saveLocationRows('shrines');
		/* STATS */
		/* 统计 */
		tempFile.writeU32(this.Offsets.RUPEES, getValue('rupees'));
		tempFile.writeU32(this.Offsets.MONS, getValue('mons'));
		var playtimeField=document.getElementById('number-playtime');
		if(typeof this.Offsets.PLAYTIME==='number' && playtimeField && playtimeField.dataset.dirty==='1'){
			var playtime=this._parseTimeString(playtimeField.value);
			if(playtime!==null)tempFile.writeU32(this.Offsets.PLAYTIME, playtime);
			playtimeField.dataset.dirty='0';
		}
		/* Only overwrite the maxima when the selector holds a usable value; a
		   nonstandard save (for example 31 hearts) leaves the selector blank and
		   must keep its stored maximum instead of writing zero. */
		var maxHearts=Number(getValue('max-hearts'));
		if(!isFinite(maxHearts) || maxHearts<=0)
			maxHearts=typeof this.Offsets.MAX_HEARTS==='number'?tempFile.readU32(this.Offsets.MAX_HEARTS):NaN;
		else if(typeof this.Offsets.MAX_HEARTS==='number')
			tempFile.writeU32(this.Offsets.MAX_HEARTS, maxHearts);
		if(typeof this.Offsets.CURRENT_HEARTS==='number'){
			var currentHearts=parseFloat(document.getElementById('number-current-hearts').value);
			if(!isFinite(currentHearts))
				currentHearts=isFinite(maxHearts)?maxHearts/4:0;
			currentHearts=Math.max(0,Math.round(currentHearts*4));
			if(isFinite(maxHearts) && maxHearts>0)currentHearts=Math.min(currentHearts,maxHearts);
			tempFile.writeU32(this.Offsets.CURRENT_HEARTS, currentHearts);
		}
		var maxStaminaBits=Number(getValue('max-stamina'));
		if(!isFinite(maxStaminaBits) || maxStaminaBits<=0)
			maxStaminaBits=typeof this.Offsets.MAX_STAMINA==='number'?tempFile.readU32(this.Offsets.MAX_STAMINA):NaN;
		else if(typeof this.Offsets.MAX_STAMINA==='number')
			tempFile.writeU32(this.Offsets.MAX_STAMINA, maxStaminaBits);
		if(typeof this.Offsets.STAMINA_CURRENT==='number'){
			var maxStaminaValue=isFinite(maxStaminaBits)?this._staminaBitsToValue(maxStaminaBits):NaN;
			var currentStamina=parseFloat(document.getElementById('number-current-stamina').value);
			if(!isFinite(currentStamina))
				currentStamina=isFinite(maxStaminaValue)?maxStaminaValue/1000:0;
			currentStamina=Math.max(0,currentStamina*1000);
			if(isFinite(maxStaminaValue) && maxStaminaValue>0)currentStamina=Math.min(currentStamina,maxStaminaValue);
			tempFile.writeF32(this.Offsets.STAMINA_CURRENT, currentStamina);
		}

		tempFile.writeU32(this.Offsets.RELIC_GERUDO, getValue('relic-gerudo'));
		tempFile.writeU32(this.Offsets.RELIC_GORON, getValue('relic-goron'));
		tempFile.writeU32(this.Offsets.RELIC_RITO, getValue('relic-rito'));
		this._saveChampionCooldowns();

		tempFile.writeU32(this.Offsets.KOROK_SEED_COUNTER, getValue('koroks'));
		tempFile.writeU32(this.Offsets.DEFEATED_HINOX_COUNTER, getValue('defeated-hinox'));
		tempFile.writeU32(this.Offsets.DEFEATED_TALUS_COUNTER, getValue('defeated-talus'));
		tempFile.writeU32(this.Offsets.DEFEATED_MOLDUGA_COUNTER, getValue('defeated-molduga'));

		if(typeof this.Offsets.FIRST_TOUCHDOWN==='number'){
			tempFile.writeU32(this.Offsets.FIRST_TOUCHDOWN, getField('checkbox-footprint-mode').checked?1:0);
		}

		/* MOTORCYCLE */
		/* 摩托车 */
		if(this.Offsets.MOTORCYCLE){
			tempFile.writeU32(this.Offsets.MOTORCYCLE, getField('checkbox-motorcycle').checked?1:0);
		}



		/* COORDINATES */
		/* 坐标 */
		tempFile.writeF32(this.Offsets.PLAYER_POSITION, getValue('pos-x'));
		tempFile.writeF32(this.Offsets.PLAYER_POSITION+8, getValue('pos-y'));
		tempFile.writeF32(this.Offsets.PLAYER_POSITION+16, getValue('pos-z'));

		this._writeString(this.Offsets.MAP, getValue('pos-map'))
		this._writeString(this.Offsets.MAPTYPE, getValue('pos-maptype'))

		this._writeHorsePosition(getValue('pos-x-horse'),getValue('pos-y-horse'),getValue('pos-z-horse'));


		/* ITEMS */
		/* 物品 */
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			if(document.getElementById('number-item'+i) || document.getElementById('select-item'+i))
				tempFile.writeU32(this._getItemQuantityOffset(i), this._getItemRawValueFromDoc(i,this._loadItemName(i)));
			else
				break;
		}

		/* modifiers */
		/* 修饰符 */
		var modifierCategories=['weapon','bow','shield'];
		for(var i=0; i<3; i++){
			var category = modifierCategories[i];
			var offset = this.Offsets["FLAGS_"+category.toUpperCase()];
			var valueOffset = this.Offsets["FLAGSV_"+category.toUpperCase()];
			var container = document.getElementById("container-"+category+"s");
			for(var j=0; j<container.children.length; j++){
				var row = container.children[j];
				var itemNumber = this._getItemNumberFromRow(row);
				var modifierIndex=this._getItemModifierIndex(Number(itemNumber), category+'s');
				if(document.getElementById('select-modifier-'+category+'s-'+itemNumber) && modifierIndex<this._getModifierCapacity(category+'s')){
					tempFile.writeU32(offset+modifierIndex*8, getValue('modifier-'+category+'s-'+itemNumber));
					tempFile.writeU32(valueOffset+modifierIndex*8, getValue('modifier-'+category+'s-value-'+itemNumber));
				}
			}
		}
	}
}





/* TABS */
/*标签*/
var availableTabs=['home','weapons','bows','shields','clothes','materials','food','other','map','towers','shrines','horses','master','about'];


var currentTab;
function showTab(newTab){
	currentTab=newTab;
	for(var i=0; i<availableTabs.length; i++){
		document.getElementById('tab-button-'+availableTabs[i]).className=currentTab===availableTabs[i]?'tab-button active':'tab-button';
		document.getElementById('tab-'+availableTabs[i]).style.display=currentTab===availableTabs[i]?'block':'none';
	}

	document.getElementById('the-editor').classList.toggle('map-active', newTab==='map');
	document.getElementById('add-item-button').style.display=(newTab==='home' || newTab==='map' || newTab==='towers' || newTab==='shrines' || newTab==='horses' || newTab==='clothes' || newTab==='master' || newTab==='about')? 'none':'block';

	if(newTab==='map') BOTWMap.open();
	if(newTab==='horses') SavegameEditor._updateHorseRows();

	if(newTab==='master'){
		if(BOTWMasterEditor.isLoaded())
			BOTWMasterEditor.refreshResults();
		else
			BOTWMasterEditor.loadHashes();
	}
}

function openDonate(){
	document.getElementById('treatCoke_bg').style.display='block';
	document.getElementById('treatCoke').style.display='block';
}
function openAbout(){
	document.querySelector('#dialog-about .about-body').innerHTML=document.getElementById('tab-about').innerHTML;
	MarcDialogs.open('about');
}



/*
function setValueByHash(hash, val){
	var offset=SavegameEditor._searchHash(hash);
	if(offset){
		if(val.length && val.length===3){
			SavegameEditor._writeValue(offset, val[0]);
			SavegameEditor._writeValue(offset, val[1], 1);
			SavegameEditor._writeValue(offset, val[2], 2);
		}else if(typeof val==='string'){
			SavegameEditor._writeString64(offset, val);
		}else{
			SavegameEditor._writeValue(offset, val);
		}
	}else{
		alert('invalid hash '+SavegameEditor._toHexInt(hash));
	}
}*/

function setBooleans(hashTable, counterElement){
	var counter=0;
	for(var i=0;i<hashTable.length; i++){
		var offset=SavegameEditor._searchHash(hashTable[i]);
		if(offset && !tempFile.readU32(offset+4)){
			tempFile.writeU32(offset+4, 1);
			counter++;
		}
	}

	if(counterElement)
		setValue(counterElement, parseInt(getValue(counterElement))+counter);
	return counter;
}

function updateAllRunesButton(){
	var button=document.getElementById('button-all-runes');
	if(!button)return;
	var all=Object.keys(SavegameEditor.Constants.RUNES).every(function(rune){
		var field=document.getElementById('rune-'+rune);
		return !field || field.disabled || field.checked;
	});
	button.textContent=all?'全部取消':'全部解锁';
}
function toggleAllRunes(){
	var keys=Object.keys(SavegameEditor.Constants.RUNES);
	var all=keys.every(function(rune){
		var field=document.getElementById('rune-'+rune);
		return !field || field.disabled || field.checked;
	});
	keys.forEach(function(rune){
		var field=document.getElementById('rune-'+rune);
		if(!field || field.disabled)return;
		field.checked=!all;
		field.dataset.dirty='1';
	});
	updateAllRunesButton();
}

function unlockKoroks(){
	var unlockedKoroks=setBooleans(BOTW_Data.KOROKS,'koroks');
	var offset=SavegameEditor._searchHash(0x64622a86); //HiddenKorok_Complete 隐藏的克洛洛完成
	if(offset!==false)tempFile.writeU32(offset+4, 1);

	//search korok seeds in inventory
	//在库存中搜索korok种子
	for(var i=0; i<SavegameEditor.Constants.MAX_ITEMS; i++){
		if(SavegameEditor._loadItemName(i)==='Obj_KorokNuts'){
			setValue('item'+i, parseInt(getValue('item'+i))+unlockedKoroks);
			break;
		}
	}
	MarcDialogs.alert('获得了 <span class="msgnb">'+unlockedKoroks+'</span> 个 [<span class="msgnm"> 克洛洛的果实 </span>]');
}

function defeatAllHinox(){
	var unlockedKoroks=setBooleans(BOTW_Data.DEFEATED_HINOX,'defeated-hinox');
	MarcDialogs.alert('打败了 <span class="msgnb">'+unlockedKoroks+'</span> 只 [<span class="msgnm"> 西诺克斯 </span>]');
}
function defeatAllTalus(){
	var unlockedKoroks=setBooleans(BOTW_Data.DEFEATED_TALUS,'defeated-talus');
	MarcDialogs.alert('打败了 <span class="msgnb">'+unlockedKoroks+'</span> 只 [<span class="msgnm"> 岩石巨人 </span>]');
}
function defeatAllMolduga(){
	var unlockedKoroks=setBooleans(BOTW_Data.DEFEATED_MOLDUGA,'defeated-molduga');
	MarcDialogs.alert('打败了 <span class="msgnb">'+unlockedKoroks+'</span> 只 [<span class="msgnm"> 莫尔德拉吉克 </span>]');
}
function resetBooleans(hashes, counterElement){
    var count=0;
    hashes.forEach(function(hash){var offset=SavegameEditor._searchHash(hash);if(offset!==false && tempFile.readU32(offset+4)){tempFile.writeU32(offset+4,0);count++;}});
    if(counterElement)setValue(counterElement,0);
    return count;
}
function clearKoroks(){
    var count=resetBooleans(BOTW_Data.KOROKS,'koroks');
    var offset=SavegameEditor._searchHash(0x64622a86);if(offset!==false)tempFile.writeU32(offset+4,0);
    for(var i=0;i<SavegameEditor.Constants.MAX_ITEMS;i++)if(SavegameEditor._loadItemName(i)==='Obj_KorokNuts'){setValue('item'+i,0);break;}
    MarcDialogs.alert('已清除 '+count+' 个克洛洛收集标记和持有果实。');
}
function clearHinox(){MarcDialogs.alert('已清除 '+resetBooleans(BOTW_Data.DEFEATED_HINOX,'defeated-hinox')+' 个西诺克斯击败标记。');}
function clearTalus(){MarcDialogs.alert('已清除 '+resetBooleans(BOTW_Data.DEFEATED_TALUS,'defeated-talus')+' 个岩石巨人击败标记。');}
function clearMolduga(){MarcDialogs.alert('已清除 '+resetBooleans(BOTW_Data.DEFEATED_MOLDUGA,'defeated-molduga')+' 个莫尔德拉吉克击败标记。');}
function getLynelTargets(){
    var selection=document.getElementById('select-lynel-mode').value;
    var mode=SavegameEditor._searchHash(3843184354);
    if(mode===false)mode=SavegameEditor._searchHash(1672255862);
    var master=selection==='master' || (selection==='auto' && mode!==false && !!tempFile.readU32(mode+4));
    return {hashes:BOTW_Data.LYNEL_COMMON.concat(master?BOTW_Data.LYNEL_MASTER:[]),unknown:selection==='auto' && mode===false};
}
function defeatAllLynels(){
    var target=getLynelTargets(),count=setBooleans(target.hashes);
    MarcDialogs.alert('打败了 '+count+' 只人马。'+(target.unknown?'存档未提供模式字段；可选择大师模式后再次操作。':''));
}
function clearLynels(){MarcDialogs.alert('已清除 '+resetBooleans(BOTW_Data.LYNEL_COMMON.concat(BOTW_Data.LYNEL_MASTER))+' 个人马击败标记。');}
function addLynelsToMap(){
    var target=getLynelTargets(),count=addToMap(target.hashes,SavegameEditor.Constants.ICON_TYPES.SKULL);
    MarcDialogs.alert('已添加 '+count+' 个人马图钉。'+(target.unknown?'存档未提供模式字段；可选择大师模式后再次操作。':''));
}
function treatCoke(){
	MarcDialogs.alert('打败了 <span class="msgnb">'+unlockedKoroks+'</span> 只 [<span class="msgnm"> 莫尔德拉吉克 </span>]');
}
function visitAllLocations(){
	var missingLocations=setBooleans(BOTW_Data.LOCATIONS);
	MarcDialogs.alert('访问了 <span class="msgnb">'+missingLocations+'</span> 个 [<span class="msgnm"> 未知的地点 </span>]');
}
function updateLocationGroup(group, clear){
    var names={towers:'高塔',stables:'驿站',towns:'村镇',beasts:'神兽地点',other:'其他地点',shrines:'神庙'};
    var hashes=BOTW_Data.LOCATION_GROUPS[group];if(!hashes)return;
    var present=0,visited=0;
    hashes.forEach(function(hash){var offset=SavegameEditor._searchHash(hash);if(offset!==false){present++;if(tempFile.readU32(offset+4))visited++;}});
    if(!present){MarcDialogs.alert('当前存档中未找到'+names[group]+'访问记录，无法'+(clear?'清除':'标记')+'。');return;}
    var count=clear?resetBooleans(hashes):setBooleans(hashes);
    var message=(clear?'本次清除 '+count+' 处':'本次新增访问 '+count+' 处')+names[group]+'；当前已访问 '+(clear?0:visited+count)+' / '+present+'。';
    if(present<hashes.length)message+='存档中未找到 '+(hashes.length-present)+' 个对应记录。';
    MarcDialogs.alert(message);
}
function visitLocationGroup(group){updateLocationGroup(group,false);}
function clearLocationGroup(group){updateLocationGroup(group,true);}
function pinLocationGroup(group){
	var names={towers:'高塔',stables:'驿站',towns:'村镇',beasts:'神兽地点',other:'其他地点',shrines:'神庙'};
	if(!BOTW_Data.LOCATION_GROUPS[group])return;
	var count=addToMap(BOTW_Data.LOCATION_GROUPS[group],SavegameEditor.Constants.ICON_TYPES.STAR);
	MarcDialogs.alert('已添加 '+count+' 个'+names[group]+'图钉。');
}
function openMapTargets(hashes, name, suffix){
	var present=0, opened=0;
	for(var i=0;i<hashes.length;i++){
		var offset=SavegameEditor._searchHash(hashes[i]);
		if(offset!==false){present++;if(tempFile.readU32(offset+4))opened++;}
	}
	if(!present){
		MarcDialogs.alert('当前存档中未找到'+name+'标记，无法开启。');
		return;
	}
	var added=setBooleans(hashes);
	var message='本次新开启 '+added+' 个'+name+'；当前已开启 '+(opened+added)+' / '+present+'。';
	if(present<hashes.length)message+='存档中未找到 '+(hashes.length-present)+' 个对应标记。';
	if(suffix)message+=suffix;
	MarcDialogs.alert(message);
}
function openAllTowers(){
    var hashes=BOTW_Data.MAP_TOWER_OPEN,locations=BOTW_Data.LOCATION_GROUPS.towers;
    var present=0,opened=0,locationPresent=0;
    hashes.forEach(function(hash){var offset=SavegameEditor._searchHash(hash);if(offset!==false){present++;if(tempFile.readU32(offset+4))opened++;}});
    locations.forEach(function(hash){if(SavegameEditor._searchHash(hash)!==false)locationPresent++;});
    if(!present){MarcDialogs.alert('当前存档中未找到高塔地图标记，无法开启。');return;}
    var added=setBooleans(hashes);setBooleans(locations);
    var message='本次新开启 '+added+' 个高塔地图标记；当前已开启 '+(opened+added)+' / '+present+'。';
    if(present<hashes.length || locationPresent<locations.length)message+='存档缺少部分高塔记录。';
    MarcDialogs.alert(message);
}
function openAllShrines(){
    var hashes=BOTW_Data.SHRINE_OPEN,locations=BOTW_Data.LOCATION_GROUPS.shrines;
    var present=0,opened=0,locationPresent=0;
    hashes.forEach(function(hash){var offset=SavegameEditor._searchHash(hash);if(offset!==false){present++;if(tempFile.readU32(offset+4))opened++;}});
    locations.forEach(function(hash){if(SavegameEditor._searchHash(hash)!==false)locationPresent++;});
    if(!present){MarcDialogs.alert('当前存档中未找到神庙传送点标记，无法开启。');return;}
    var added=setBooleans(hashes);setBooleans(locations);
    var message='神庙传送点已开启（'+(opened+added)+' / '+present+'）。';
    if(present<hashes.length || locationPresent<locations.length)message+='存档缺少部分神庙记录。';
    MarcDialogs.alert(message);
}
function closeMapTargets(hashes, name, suffix){
    var present=0;
    hashes.forEach(function(hash){if(SavegameEditor._searchHash(hash)!==false)present++;});
    if(!present){MarcDialogs.alert('当前存档中未找到'+name+'标记，无法关闭。');return;}
    var count=resetBooleans(hashes);
    var message='本次关闭 '+count+' 个'+name+'；当前已开启 0 / '+present+'。';
    if(present<hashes.length)message+='存档中未找到 '+(hashes.length-present)+' 个对应标记。';
    if(suffix)message+=suffix;
    MarcDialogs.alert(message);
}
function closeAllTowers(){closeMapTargets(BOTW_Data.MAP_TOWER_OPEN,'高塔地图标记');}
function closeAllShrines(){closeMapTargets(BOTW_Data.SHRINE_OPEN,'神庙传送点');}
function pinLocation(kind,index){
	var data=SavegameEditor._locationData(kind),name=SavegameEditor._locationRowName(data,index);
	var count=addToMap([data.hashes[index]],SavegameEditor.Constants.ICON_TYPES.STAR);
	MarcDialogs.alert(count?'已将'+name+'添加到地图图钉。':'未添加图钉：'+name+'已访问，或地图上已有同位置图钉。');
}
function batchLocation(kind,action){
	/* Keep unsaved per-row toggles before running a batch command. */
	SavegameEditor._saveLocationRows(kind);
	if(action==='visit')visitLocationGroup(kind);
	else if(action==='clear')clearLocationGroup(kind);
	else if(action==='open'){if(kind==='towers')openAllTowers();else openAllShrines();}
	else if(action==='close'){if(kind==='towers')closeAllTowers();else closeAllShrines();}
	else if(action==='pin')pinLocationGroup(kind);
	else if(action==='unpin')removeGroupPins(kind);
	SavegameEditor._loadLocationRows(kind);
}
function setCompendiumToStock(){
	var setToStock=0;
	for(var i=0; i<BOTW_Data.PICTURE_BOOK_SIZE.length; i++){
		var offset=SavegameEditor._searchHash(BOTW_Data.PICTURE_BOOK_SIZE[i]);
		if(typeof offset === 'number'){
			var val=tempFile.readU32(offset+4);
			if(val && val!==0xffffffff){
				tempFile.writeU32(offset+4, 0xffffffff);
				setToStock++;
			}
		}
	}
	MarcDialogs.alert('已经将 <span class="msgnb">'+setToStock+'</span> 张照片重制为库存。<br/> 现在你可以安全的删除<span class="msgnm"><u>pict_book</u>文件夹</span>下的所有图片');
}

var mapPinCount = 0;
var MAX_MAP_PINS = 100;
function removeTravelMedallionPins(){
	if(typeof SavegameEditor.Offsets.MapApp_MapIconNo!=='number'||typeof SavegameEditor.Offsets.MapApp_MapIconPos!=='number')return;
	var types=[],positions=[];
	iterateMapPins(function(value,offset){types.push({value:value,offset:offset});return true;});
	iterateMapPinLocations(function(value,offset){positions.push({raw:tempFile.readU32(offset),offset:offset});return true;});
	if(positions.length!==types.length*3 || !types.some(function(pin){return pin.value===42;}))return;
	var keep=[];types.forEach(function(pin,i){if(pin.value!==0xffffffff && pin.value!==42)keep.push({value:pin.value,raw:positions.slice(i*3,i*3+3).map(function(p){return p.raw;})});});
	types.forEach(function(pin,i){var entry=keep[i];tempFile.writeU32(pin.offset,entry?entry.value:0xffffffff);for(var j=0;j<3;j++){var pos=positions[i*3+j];if(entry)tempFile.writeU32(pos.offset,entry.raw[j]);else tempFile.writeF32(pos.offset,j===0?-100000:0);}});
	loadMapPins();
}
function loadMapPins(){
	// Read Pin Types
	// 读取引脚类型
	var count = 0;
	iterateMapPins(function(val){
		if (val == 0xffffffff){
			return false;
		}
		count++;
		//console.log(count, val)
		//控制台日志（计数，值）
		return true;
	})
	// to debug saved locations
	// 调试保存的位置
	// var i = 0;
	// iterateMapPinLocations(function(val, offset){
	// 	if (i % 3 == 0){
	// 		console.log("-----")
	// 		if (val == -100000){
	// 			return false;
	// 		}
	// 	}
	// 	i++
	// 	console.log(val)
	// 	return true
	// })
	mapPinCount = count;
	setValue('number-map-pins', count);
}

// The game stores per-enemy counts, not an independent score.
function scalingEntries(){return BOTW_Data.SCALING_FLAGS.map(function(entry){var offset=SavegameEditor._searchHash(entry.hash);return {offset:offset,point:entry.point,max:entry.max,count:offset===false?0:Math.max(0,tempFile.readU32(offset+4)|0)};}).filter(function(entry){return entry.offset!==false;});}
function scalingScore(entries){return entries.reduce(function(total,e){return total+e.point*e.count;},0);}
function loadScalingScore(){
    document.getElementById('number-scaling-score').value=scalingScore(scalingEntries());
    var container=document.getElementById('scaling-entries');
    if(!container.children.length){
        BOTW_Data.SCALING_FLAGS.forEach(function(entry,index){
            var row=document.createElement('div');row.className='scaling-entry';
            var label=document.createElement('label');label.htmlFor='scaling-count-'+index;label.textContent=entry.name+'（0～'+entry.max+'）';label.title=entry.key;
            var point=document.createElement('span');point.textContent=entry.point+' 分 / 次';
            var input=document.createElement('input');input.type='number';input.id='scaling-count-'+index;input.min='0';input.max=entry.max;input.step='1';input.setAttribute('aria-label',entry.name+'击败计数');
            var subtotal=document.createElement('span');subtotal.className='scaling-subtotal';
            input.addEventListener('input',function(){updateScalingCount(index,false);});
            input.addEventListener('change',function(){updateScalingCount(index,true);});
            row.append(label,point,input,subtotal);container.appendChild(row);
        });
    }
    BOTW_Data.SCALING_FLAGS.forEach(function(entry,index){
        var input=document.getElementById('scaling-count-'+index),offset=SavegameEditor._searchHash(entry.hash);
        input.disabled=offset===false;input.setCustomValidity('');
        if(offset===false){input.value='';input.placeholder='无记录';input.nextElementSibling.textContent='不可编辑';}
        else{var count=tempFile.readU32(offset+4)|0;input.value=count;input.nextElementSibling.textContent=Math.max(0,count)*entry.point+' 分';}
    });
}
function updateScalingCount(index,restoreInvalid){
    var entry=BOTW_Data.SCALING_FLAGS[index],input=document.getElementById('scaling-count-'+index),offset=SavegameEditor._searchHash(entry.hash);
    if(offset===false)return;
    var count=input.value.trim()===''?NaN:Number(input.value);
    if(!Number.isInteger(count)){
        input.setCustomValidity('请输入 0 到 '+entry.max+' 的整数');
        if(restoreInvalid){input.value=tempFile.readU32(offset+4)|0;input.setCustomValidity('');}
        return;
    }
    count=Math.max(0,Math.min(entry.max,count));
    input.value=count;
    input.setCustomValidity('');tempFile.writeU32(offset+4,count);
    input.nextElementSibling.textContent=count*entry.point+' 分';
    document.getElementById('number-scaling-score').value=scalingScore(scalingEntries());
}
function setScalingScore(){
    var input=document.getElementById('number-scaling-score'), desired=input.value.trim()===''?NaN:Number(input.value), entries=scalingEntries();
    if(desired===scalingScore(entries)){MarcDialogs.alert('隐藏分没有变化。');return;}
    var max=entries.reduce(function(sum,e){return sum+e.point*e.max;},0);
    if(!Number.isInteger(desired)||desired<0||desired>max){MarcDialogs.alert('请输入 0 至 '+max+' 之间的整数隐藏分。');return;}
    var inf=0x3fffffff, costs=new Int32Array(max+1), choices=[];costs.fill(inf);costs[0]=0;
    entries.forEach(function(e){
        var next=new Int32Array(max+1), pick=new Int8Array(max+1);next.fill(inf);pick.fill(-1);
        for(var score=0;score<=max;score++)if(costs[score]!==inf){
            for(var count=0;count<=e.max && score+count*e.point<=max;count++){
                var target=score+count*e.point,cost=costs[score]+Math.abs(count-e.count);
                if(cost<next[target]){next[target]=cost;pick[target]=count;}
            }
        }
        costs=next;choices.push(pick);
    });
    if(costs[desired]===inf){MarcDialogs.alert('该分数无法由本存档的击败计数组成，请换一个分数。');return;}
    var remaining=desired;
    for(var i=entries.length-1;i>=0;i--){var count=choices[i][remaining],e=entries[i];if(count!==e.count)tempFile.writeU32(e.offset+4,count);remaining-=count*e.point;}
    loadScalingScore();MarcDialogs.alert('隐藏分已设置为 '+desired+'。');
}
function removeGroupPins(group){
    var icon=SavegameEditor.Constants.ICON_TYPES, config={koroks:[BOTW_Data.KOROKS,icon.LEAF],hinox:[BOTW_Data.DEFEATED_HINOX,icon.SKULL],talus:[BOTW_Data.DEFEATED_TALUS,icon.SHIELD],molduga:[BOTW_Data.DEFEATED_MOLDUGA,icon.CHEST],lynels:[BOTW_Data.LYNEL_COMMON.concat(BOTW_Data.LYNEL_MASTER),icon.SKULL]};
    if(BOTW_Data.LOCATION_GROUPS[group])config[group]=[BOTW_Data.LOCATION_GROUPS[group],icon.STAR];
    if(!config[group])return;
    var points=config[group][0].map(function(hash){return BOTW_Data.COORDS[hash];}).filter(Boolean),type=config[group][1],types=[],positions=[];
    iterateMapPins(function(value,offset){types.push({value:value,offset:offset});return true;});
    iterateMapPinLocations(function(value,offset){positions.push({value:value,raw:tempFile.readU32(offset),offset:offset});return true;});
    if(positions.length!==types.length*3){MarcDialogs.alert('地图图钉数据不完整，无法安全移除。');return;}
    var keep=[],removed=0;
    types.forEach(function(pin,i){
        var p=positions.slice(i*3,i*3+3);
        if(pin.value===0xffffffff)return;
        if(pin.value===type && points.some(function(point){return dist(p[0].value,p[1].value,p[2].value,point)<0.5;})){removed++;return;}
        keep.push({value:pin.value,raw:p.map(function(v){return v.raw;})});
    });
    if(removed)types.forEach(function(pin,i){
        var entry=keep[i];tempFile.writeU32(pin.offset,entry?entry.value:0xffffffff);
        for(var j=0;j<3;j++){var pos=positions[i*3+j];if(entry)tempFile.writeU32(pos.offset,entry.raw[j]);else tempFile.writeF32(pos.offset,j===0?-100000:0);}
    });
    loadMapPins();MarcDialogs.alert('已移除 '+removed+' 个对应图钉。');
}

function guessMainFieldGrid() {
	if (getValue('pos-maptype') == "MainField")
		setValue("pos-map",guessMainFieldGridInternal(getValue("pos-x"), getValue("pos-z")))
}

function fixDungeonCoordinates() {
	var dungeon = getValue('pos-map')
	if (dungeon == "RemainsFire") {
		setValue('pos-x', 0)
		setValue('pos-y',16.8)
		setValue('pos-z',69.5)
	} else if (dungeon == "RemainsWater") {
		setValue('pos-x',47.7)
		setValue('pos-y',6.05)
		setValue('pos-z',6.3)
	} else if (dungeon == "RemainsWind") {
		setValue('pos-x',0)
		setValue('pos-y',3.4)
		setValue('pos-z',-77.7)
	} else if (dungeon == "RemainsElectric") {
		setValue('pos-x',0)
		setValue('pos-y',71.9)
		setValue('pos-z',3.7)
	} else if (dungeon == "FinalTrial") {
		setValue('pos-x',0)
		setValue('pos-y',-0.4)
		setValue('pos-z',64.5)
	}
}

function guessMainFieldGridInternal(xpos, zpos) {
	// A1 = -4974.629, -3974.629
	// J8 =  4974.629,  3974.629
	// X and letter part of grid: west/east
	// 网格的 X 和字母部分：西/东
	// Z and number part of grid: north/south
	// 网格的 Z 和数字部分：北/南

	// grid also visible at https://mrcheeze.github.io/botw-object-map/
	// 网格也可见于 https://mrcheeze.github.io/botw-object-map/

	// idea: Take position fraction out of the whole grid and divide equally.
	// idea: 从整个网格中取出position fraction，平分。

	var gridvalX = Math.min(10, Math.max(1, Math.trunc((xpos + 4974.629) / 9949.258 * 10 + 1)))
	var gridvalZ = Math.min( 8, Math.max(1, Math.trunc((zpos + 3974.629) / 7949.258 * 8  + 1)))

	return String.fromCharCode(64 + gridvalX) + '-' + gridvalZ
}

function clearMapPins(){
	// types
	// 类型
	var count = 0;
	iterateMapPins(function(val,offset){
		if (val != 0xffffffff){
			count++;
			tempFile.writeU32(offset, 0xffffffff)
		}
		return true;
	})

	var count2 =0;
	var i = 0;
	iterateMapPinLocations(function(val, offset){
		var expect = i % 3 == 0 ? -100000 : 0;
		i++;
		if (val != expect){
			count2++
			tempFile.writeF32(offset, expect)
		}
		return true
	})
	if (count2 / 3 > count){
		count = count2 / 3
	}
	mapPinCount = 0;
	setValue('number-map-pins', 0);
	MarcDialogs.alert('<span class="msgnm"><u>删除</u></span>了 <span class="msgnb">'+count+'</span> 个 [<span class="msgnm"> 地图图钉 </span>]');
}

function iterateMapPins(f){
	var offset = SavegameEditor.Offsets.MapApp_MapIconNo-4;
	for (var i = 0;; i++){
		var base = offset + (8 * i)
		var hdr = tempFile.readU32(base)
		var val = tempFile.readU32(base + 4)
		//if (hdr != SavegameEditor.Constants.MAP_ICONS){
		if (hdr != SavegameEditor.Headers.MapApp_MapIconNo){
			break
		}
		if (!f(val,base+4)){
			break
		}
	}
}
function iterateMapPinLocations(f){
	var offset = SavegameEditor.Offsets.MapApp_MapIconPos-4;
	for (var i = 0;; i++){
		var base = offset + (8 * i)
		var hdr = tempFile.readU32(base)
		var val = tempFile.readF32(base + 4)
		if (hdr != SavegameEditor.Headers.MapApp_MapIconPos){
			break
		}
		if(!f(val,base+4)){
			break
		}
	}
}

function dist(px,py,pz,l){
	// 2d seems to work better than 3d
	// 2d 似乎比 3d 效果更好
	return Math.sqrt((Math.pow(l[0]-px,2))+(Math.pow(l[2]-pz,2)))
}



function addToMap(data, icon){
	var px=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION);
	var py=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION+8);
	var pz=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION+16);

	var points = [];
	for (var i = 0; i<data.length; i++){
		var l = BOTW_Data.COORDS[data[i]]
		if (l){
			points.push({H:data[i], L:l})
		}
	}
	// fill closest first
	// 先填充最近的
	points.sort(function(a,b){
		var aDist = dist(px,py,pz,a.L);
		var bDist = dist(px,py,pz,b.L);
		return aDist - bDist
	})
	var pinned=[],coordinates=[];
	iterateMapPinLocations(function(value){
		coordinates.push(value);
		if(coordinates.length===3){if(coordinates[0]!==-100000)pinned.push(coordinates);coordinates=[];}
		return true;
	});
	var count = 0;
	for (var i = 0; i<points.length && mapPinCount<MAX_MAP_PINS; i++){
		var pt = points[i]
		var hash = pt.H;
		var offset=SavegameEditor._searchHash(hash);
		if(offset && !tempFile.readU32(offset + 4) && !pinned.some(function(point){return dist(point[0],point[1],point[2],pt.L)<0.5})){
			addMapPin(icon, pt.L)
			pinned.push(pt.L);
			count++;
			mapPinCount++;
		}
	}
	setValue('number-map-pins', mapPinCount);
	return count;
}

function addMapPin(icon, location){
	// add pin to next availible location.
	// 将 pin 添加到下一个可用位置。
	iterateMapPins(function(val,offset){
		if (val == 0xffffffff){
			tempFile.writeU32(offset, icon)
			return false
		}
		return true;
	})
	var i = 0;
	var added = false;
	iterateMapPinLocations(function(val, offset){
		if (i%3 != 0){
			i++
			return true;
		}
		i++
		if (val == -100000){
			added = true;
			tempFile.writeF32(offset,location[0])
			tempFile.writeF32(offset+8,location[1])
			tempFile.writeF32(offset+16,location[2])
			return false;
		}
		return true;
	})
}

function addKoroksToMap(){
	var n = addToMap(BOTW_Data.KOROKS, SavegameEditor.Constants.ICON_TYPES.LEAF);
	MarcDialogs.alert('将 <span class="msgnb">'+n+'</span> 个剩余的 [<span class="msgnm"> 克洛洛的果实 </span>] 图钉添加到地图');
}

function addHinoxToMap(){
	var n = addToMap(BOTW_Data.DEFEATED_HINOX, SavegameEditor.Constants.ICON_TYPES.SKULL);
	MarcDialogs.alert('将 <span class="msgnb">'+n+'</span> 个剩余的 [<span class="msgnm"> 西诺克斯 </span>] 图钉添加到地图');
}

function addTalusToMap(){
	var n = addToMap(BOTW_Data.DEFEATED_TALUS, SavegameEditor.Constants.ICON_TYPES.SHIELD);
	MarcDialogs.alert('将 <span class="msgnb">'+n+'</span> 个剩余的 [<span class="msgnm"> 岩石巨人 </span>] 图钉添加到地图');
}

function addMoldugaToMap(){
	var n = addToMap(BOTW_Data.DEFEATED_MOLDUGA, SavegameEditor.Constants.ICON_TYPES.CHEST);
	MarcDialogs.alert('将 <span class="msgnb">'+n+'</span> 个剩余的 [<span class="msgnm"> 莫尔德拉吉克 </span>] 图钉添加到地图');
}

function addLocationsToMap(){
	var n = addToMap(BOTW_Data.LOCATIONS, SavegameEditor.Constants.ICON_TYPES.STAR);
	MarcDialogs.alert('将 <span class="msgnb">'+n+'</span> 个图钉添加到地图');
}


/* MarcTooltips.js v20200216 - Marc Robledo 2014-2020 - http://www.marcrobledo.com/license */
var MarcTooltips=function(){var n=/MSIE 8/.test(navigator.userAgent);function d(t,e,o){n?t.attachEvent("on"+e,o):t.addEventListener(e,o,!1)}function u(t){void 0!==t.stopPropagation?t.stopPropagation():t.cancelBubble=!0}function g(t){if(/^#[0-9a-zA-Z_\-]+$/.test(t))return[document.getElementById(t.replace("#",""))];var e=document.querySelectorAll(t);if(n){for(var o=[],i=0;i<e.length;i++)o.push(e[i]);return o}return Array.prototype.slice.call(e)}var h=function(t,e,o){t.className=t.className.replace(/position-\w+/,"position-"+e.position).replace(/align-\w+/,"align-"+e.align);var i=(window.pageXOffset||document.documentElement.scrollLeft)-(document.documentElement.clientLeft||0),n=(window.pageYOffset||document.documentElement.scrollTop)-(document.documentElement.clientTop||0);e.fixed&&(n=i=0);var l=t.attachedTo.getBoundingClientRect().left,a=t.attachedTo.getBoundingClientRect().top,s=t.attachedTo.offsetWidth,p=t.attachedTo.offsetHeight;if("up"===e.position?t.style.top=parseInt(a+n-t.offsetHeight)+"px":"down"===e.position?t.style.top=parseInt(a+n+p)+"px":"top"===e.align?t.style.top=parseInt(a+n)+"px":"bottom"===e.align?t.style.top=parseInt(a+n-(t.offsetHeight-p))+"px":t.style.top=parseInt(a+n-parseInt((t.offsetHeight-p)/2))+"px","up"===e.position||"down"===e.position?"left"===e.align?t.style.left=parseInt(l+i)+"px":"right"===e.align?t.style.left=parseInt(l+i-(t.offsetWidth-s))+"px":t.style.left=parseInt(l+i-parseInt((t.offsetWidth-s)/2))+"px":"left"===e.position?t.style.left=parseInt(l+i-t.offsetWidth)+"px":"right"===e.position&&(t.style.left=parseInt(l+i+s)+"px"),o){var r={position:e.position,align:e.align,fixed:e.fixed},c=parseInt(t.style.left.replace("px","")),f=parseInt(t.style.top.replace("px","")),d=c+t.offsetWidth,u=f+t.offsetHeight,g=(i=window.scrollX,n=window.scrollY,Math.max(document.documentElement.clientWidth,window.innerWidth||0)),m=Math.max(document.documentElement.clientHeight,window.innerHeight||0);"up"===e.position||"down"===e.position?(g<d?r.align="right":c<i&&(r.align="left"),f<n?r.position="down":n+m<u&&(r.position="up")):(m<u?r.align="bottom":f<n&&(r.align="top"),c<i?r.position="right":i+g<d&&(r.position="left")),h(t,r,!1)}},m={};d(window,"load",function(){d(n?document:window,"click",function(){for(key in m)/ visible$/.test(m[key].className)&&/:true:/.test(key)&&(m[key].className=m[key].className.replace(" visible",""))}),d(window,"resize",function(){for(key in m)/ visible$/.test(m[key].className)&&m[key].attachedTo&&h(m[key],m[key].tooltipInfo,!0)})});function y(t){var e=t.currentTarget||t.srcElement;e.title&&(e.setAttribute("data-tooltip",e.title),e.title=""),(e.tooltip.attachedTo=e).tooltip.innerHTML=e.getAttribute("data-tooltip"),e.tooltip.className+=" visible",h(e.tooltip,e.tooltip.tooltipInfo,!0)}function w(t){var e=t.currentTarget||t.srcElement;e.tooltip.className=e.tooltip.className.replace(" visible","")}return{add:function(t,e){var o="down",i="center",n=!1,l=!1,a=!1,s=!1,p=!1;e&&(e.position&&/^(up|down|left|right)$/i.test(e.position)&&(o=e.position.toLowerCase()),e.align&&/^(top|bottom|left|right)$/i.test(e.align)&&(("up"!==o&&"down"!==o||"left"!==e.align&&"right"!==e.align)&&("left"!==o&&"right"!==o||"top"!==e.align&&"bottom"!==e.align)||(i=e.align.toLowerCase())),l=e.clickable||e.onClick||e.onclick||!1,a=e.focusable||e.onFocus||e.onfocus||!1,s=e.fixed||e.positionFixed||!1,n=e.class||e.className||e.customClass||e.customClassName||!1,p=e.text||e.customText||!1);for(var r=function(t){if("string"==typeof t)return g(t);if(t.length){for(var e=[],o=0;o<t.length;o++)"string"==typeof t[o]?e=e.concat(g(t[o])):e.push(t[o]);return e}return[t]}(t),c=function(t,e,o,i,n){var l=t+":"+e+":"+o+":"+i;if(m[l])return m[l];var a=document.createElement("div");return a.className="tooltip position-"+t+" align-"+e,a.className+="left"===t||"right"===t?" position-horizontal":" position-vertical",i&&(a.className+=" "+i),a.style.position=n?"fixed":"absolute",a.style.zIndex="9000",a.style.top="0",a.style.left="0",a.attachedTo=null,a.tooltipInfo={position:t,align:e,fixed:n},o&&d(a,"click",u),m[l]=a,document.body.appendChild(a),a}(o,i,l||a,n,s),f=0;f<r.length;f++)p?r[f].setAttribute("data-tooltip",p):r[f].title&&r[f].setAttribute("data-tooltip",r[f].title),r[f].title="",r[f].tooltip=c,a?(d(r[f],"focus",y),d(r[f],"blur",w),d(r[f],"click",u)):l?(d(r[f],"click",y),d(r[f],"click",u)):(d(r[f],"mouseover",y),d(r[f],"mouseout",w))}}}();

function updateHeaderPosition(){
	var h=document.getElementById('header-top').getBoundingClientRect().height;
	document.getElementById('header').style.top='-'+h+'px';
}
window.addEventListener('load', updateHeaderPosition, false);
window.addEventListener('resize', updateHeaderPosition, false);

if(typeof String.endsWith==='undefined'){
	String.prototype.endsWith=function(search){
		return (new RegExp(search+'$')).test(this)
	};
}
if(typeof String.startsWith==='undefined'){
	String.prototype.startsWith=function(search){
		return (new RegExp('^'+search)).test(this)
	};
}










var masterModeLoaded=false;
function loadMasterMode(){
	if(!masterModeLoaded){
		var script=document.createElement('script');
		script.type='text/javascript';
		script.src='./zelda-botw.master.js';
		script.onload=function(){
			masterModeLoaded=true;
			document.getElementById('tab-button-master').disabled=false;
			//BOTWMasterEditor.prepare();
		};
		document.getElementsByTagName('head')[0].appendChild(script);
	}
}
