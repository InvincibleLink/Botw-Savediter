/*
 * 冒险日志状态字段（游戏内部 GameData 名称）。
 * 每项在存档中保存为 CRC32(名称) 对应的 bool 记录；写入 1 表示已完成/已解锁。
 * 主剧情与迷你挑战列表提取自 v1.6.0 的 Quest/QuestProduct.sbquestpack：
 * 主剧情挑战 20 项、迷你挑战 90 项，含 DLC「英杰们的诗篇」与联动任务；
 * 每项写入 _Ready、_Activated 与对应的完成标记（_Finish 或 _Finished）。
 * 缺失字段会在写入时自动跳过（例如未安装 DLC 的存档）。
 */
var BOTW_QUESTS=(function(){
	var table=(function(){
		var values=[];
		for(var n=0;n<256;n++){
			var c=n;
			for(var k=0;k<8;k++)c=c&1?(0xEDB88320^(c>>>1)):(c>>>1);
			values[n]=c>>>0;
		}
		return values;
	})();
	function hash(name){
		var c=0xffffffff;
		for(var i=0;i<name.length;i++)c=(c>>>8)^table[(c^name.charCodeAt(i))&255];
		return (c^0xffffffff)>>>0;
	}
	return {
		hash:hash,
		MAIN:[
		"FirstTower_Ready", "FirstTower_Activated", "FirstTower_Finish",
		"FindDungeon_Ready", "FindDungeon_Activated", "FindDungeon_Finish",
		"GanonQuest_Ready", "GanonQuest_Activated", "GanonQuest_Finished",
		"Find_Impa_Ready", "Find_Impa_Activated", "Find_Impa_Finish",
		"Get_MasterSword_Ready", "Get_MasterSword_Activated", "Get_MasterSword_Finish",
		"Find_4Relic_Ready", "Find_4Relic_Activated", "Find_4Relic_Finish",
		"CarryingBlueFireEXMini_Ready", "CarryingBlueFireEXMini_Activated", "CarryingBlueFireEXMini_Finish",
		"Wind_Relic_Ready", "Wind_Relic_Activated", "Wind_Relic_Finished",
		"Fire_Relic_Ready", "Fire_Relic_Activated", "Fire_Relic_Finished",
		"GotoZoraVillage_Ready", "GotoZoraVillage_Activated", "GotoZoraVillage_Finish",
		"Water_Relic_Ready", "Water_Relic_Activated", "Water_Relic_Finished",
		"Drag_Hero_Ready", "Drag_Hero_Activated", "Drag_Hero_Finish",
		"Electric_Relic_Ready", "Electric_Relic_Activated", "Electric_Relic_Finished",
		"BalladOfHeroes_Ready", "BalladOfHeroes_Activated", "BalladOfHeroes_Finish",
		"BalladOfHeroGerudo_Ready", "BalladOfHeroGerudo_Activated", "BalladOfHeroGerudo_Finish",
		"BalladOfHeroGoron_Ready", "BalladOfHeroGoron_Activated", "BalladOfHeroGoron_Finish",
		"BalladOfHeroZora_Ready", "BalladOfHeroZora_Activated", "BalladOfHeroZora_Finish",
		"BalladOfHeroRito_Ready", "BalladOfHeroRito_Activated", "BalladOfHeroRito_Finish",
		"PictureMemory_Ready", "PictureMemory_Activated", "PictureMemory_Finish",
		"FairyFountain_Ready", "FairyFountain_Activated", "FairyFountain_Finish"
		],

		// 神庙挑战只控制冒险日志，神庙的发现、传送和通关状态由神庙页管理。
		// 四项挑战使用 Finished，其余使用 Finish，按存档中的实际名称区分。
		SHRINE:[
			'Animal_Forest','BloodyMoonRelief','Cliff_Maze','CursedStatue','DarkWoods',
			'Desert_Maze','DokuroEye','DontDamageFlower','FirstOhenro','FourJewel',
			'Gaman','Gerudo_CarryIce','GodTree','GoronCamp','GoronsRock',
			'HatenoMini_ThreeTree','HatenoMini_WhiteDragon','HigakkareMini_RedDragon',
			'KnightDoll','MacuseIseki','MagneticFld','MouthofDragon','MtMotelMini_Landscape',
			'NakedIsland','Relief_Landing','Remains_Fancier','RitoRabitMountain',
			'RitoSongMystery','Rito_BrosRock','SandStorm','SearchStone','SecretofObject',
			'SeekerEye','Shadow_Sign','ShieldofKolog','Solitary_Maze','StatueofZora',
			'StolenBook','SunazarashiRace','Threebros_giant','Thunder_Sword','TwoWheels'
		].flatMap(function(name){
			var finished=['Gerudo_CarryIce','HatenoMini_ThreeTree','MtMotelMini_Landscape','RitoSongMystery'];
			return [name+'_Ready',name+'_Activated',name+(finished.includes(name)?'_Finished':'_Finish')];
		}),

		// 回忆播放记录独立于照片。大师之剑仅取回忆片段，排除前后剧情。
		// 依次为照片回忆、四英杰、大师之剑和「英杰们的诗篇」。
		MEMORIES:[
			'126_0','127_0','128_0','129_0','130_0','131_0','132_0',
			'133_0','134_0','135_0','136_0','137_0','138_0',
			'150_0','151_0','152_0','153_0','109_1',
			'660_0','661_0','662_0','663_0','664_0'
		].map(function(id){return 'IsPlayed_Demo'+id;}),

		SIDE:[
		"100enemy_Ready", "100enemy_Activated", "100enemy_Finish",
		"TreasureHunt01_Ready", "TreasureHunt01_Activated", "TreasureHunt01_Finish",
		"TreasureHunt02_Ready", "TreasureHunt02_Activated", "TreasureHunt02_Finish",
		"TreasureHunt_touzoku01_Ready", "TreasureHunt_touzoku01_Activated", "TreasureHunt_touzoku01_Finish",
		"TreasureHunt_touzoku03_Ready", "TreasureHunt_touzoku03_Activated", "TreasureHunt_touzoku03_Finish",
		"TreasureHunt_touzoku02_Ready", "TreasureHunt_touzoku02_Activated", "TreasureHunt_touzoku02_Finish",
		"TreasureHunt_touzoku04_Ready", "TreasureHunt_touzoku04_Activated", "TreasureHunt_touzoku04_Finish",
		"TreasureHunt03_Ready", "TreasureHunt03_Activated", "TreasureHunt03_Finish",
		"TreasureHunt04_Ready", "TreasureHunt04_Activated", "TreasureHunt04_Finish",
		"TreasureHunt_touzoku05_Ready", "TreasureHunt_touzoku05_Activated", "TreasureHunt_touzoku05_Finish",
		"TreasureHunt_touzoku06_Ready", "TreasureHunt_touzoku06_Activated", "TreasureHunt_touzoku06_Finish",
		"TreasureHunt_touzoku07_Ready", "TreasureHunt_touzoku07_Activated", "TreasureHunt_touzoku07_Finish",
		"TreasureHunt_touzoku08_Ready", "TreasureHunt_touzoku08_Activated", "TreasureHunt_touzoku08_Finish",
		"HatenoMini_BlueFire_Ready", "HatenoMini_BlueFire_Activated", "HatenoMini_BlueFire_Finish",
		"UMiiMini_MakeVillage_Ready", "UMiiMini_MakeVillage_Activated", "UMiiMini_MakeVillage_Finish",
		"UMiiMini_GiveCake_Ready", "UMiiMini_GiveCake_Activated", "UMiiMini_GiveCake_Finish",
		"UMiiMini_RichmansHobby_Ready", "UMiiMini_RichmansHobby_Activated", "UMiiMini_RichmansHobby_Finish",
		"HigakkareMini_StrangeMan_Ready", "HigakkareMini_StrangeMan_Activated", "HigakkareMini_StrangeMan_Finish",
		"MinakkareMini_Dragonfly_Ready", "MinakkareMini_Dragonfly_Activated", "MinakkareMini_Dragonfly_Finish",
		"HatenoMini_MyHome_Ready", "HatenoMini_MyHome_Activated", "HatenoMini_MyHome_Finish",
		"HatenoMini_DevilSeal_Ready", "HatenoMini_DevilSeal_Activated", "HatenoMini_DevilSeal_Finish",
		"HatenoMini_LoveInsects_Ready", "HatenoMini_LoveInsects_Activated", "HatenoMini_LoveInsects_Finish",
		"HatenoMini_WeaponMania_Ready", "HatenoMini_WeaponMania_Activated", "HatenoMini_WeaponMania_Finish",
		"HatenoMini_GoatThief_Ready", "HatenoMini_GoatThief_Activated", "HatenoMini_GoatThief_Finished",
		"HatenoMini_CameraBoy_Ready", "HatenoMini_CameraBoy_Activated", "HatenoMini_CameraBoy_Finish",
		"Hateno_SheikPad_PowerUp_Ready", "Hateno_SheikPad_PowerUp_Activated", "Hateno_SheikPad_PowerUp_Finish",
		"UotoriMini_SinkTreasure_Ready", "UotoriMini_SinkTreasure_Activated", "UotoriMini_SinkTreasure_Finish",
		"UotoriMini_RecipeSea_Ready", "UotoriMini_RecipeSea_Activated", "UotoriMini_RecipeSea_Finish",
		"UotoriMini_RecoverBay_Ready", "UotoriMini_RecoverBay_Activated", "UotoriMini_RecoverBay_Finish",
		"Kakariko_Cha_001_Ready", "Kakariko_Cha_001_Activated", "Kakariko_Cha_001_Finish",
		"Kakariko_Ch_Cooking2_Ready", "Kakariko_Ch_Cooking2_Activated", "Kakariko_Ch_Cooking2_Finish",
		"Kakariko_Ch_Cooking3_Ready", "Kakariko_Ch_Cooking3_Activated", "Kakariko_Ch_Cooking3_Finish",
		"Kakariko_Ch_Cooking4_Ready", "Kakariko_Ch_Cooking4_Activated", "Kakariko_Ch_Cooking4_Finish",
		"Kakariko_Ch_005_Ready", "Kakariko_Ch_005_Activated", "Kakariko_Ch_005_Finish",
		"Kakariko_Ch_004_Ready", "Kakariko_Ch_004_Activated", "Kakariko_Ch_004_Finish",
		"Kakariko_Cha_003_Ready", "Kakariko_Cha_003_Activated", "Kakariko_Cha_003_Finish",
		"OldKorok_Help_Ready", "OldKorok_Help_Activated", "OldKorok_Help_Finish",
		"Kakariko_Ch_006_Ready", "Kakariko_Ch_006_Activated", "Kakariko_Ch_006_Finish",
		"SetugenUmayadoMini_Umahonephoto_Ready", "SetugenUmayadoMini_Umahonephoto_Activated", "SetugenUmayadoMini_Umahonephoto_Finish",
		"RitoUmayadoMini_HotRecipe_Ready", "RitoUmayadoMini_HotRecipe_Activated", "RitoUmayadoMini_HotRecipe_Finish",
		"Rito_KeelSearch_Ready", "Rito_KeelSearch_Activated", "Rito_KeelSearch_Finish",
		"RitoMini_IceGolem_Ready", "RitoMini_IceGolem_Activated", "RitoMini_IceGolem_Finish",
		"RitoMini_Cook_Ready", "RitoMini_Cook_Activated", "RitoMini_Cook_Finish",
		"RitoMini_Flint_Ready", "RitoMini_Flint_Activated", "RitoMini_Flint_Finish",
		"GoronMini_ImportGem_Ready", "GoronMini_ImportGem_Activated", "GoronMini_ImportGem_Finish",
		"GoronMini_WallCrackTBox_Ready", "GoronMini_WallCrackTBox_Activated", "GoronMini_WallCrackTBox_Finish",
		"GoronCityMini_BeatGolem_Ready", "GoronCityMini_BeatGolem_Activated", "GoronCityMini_BeatGolem_Finish",
		"SanrokuMini_Lizard_Ready", "SanrokuMini_Lizard_Activated", "SanrokuMini_Lizard_Finish",
		"HyrulePlainMini_Balloon_Ready", "HyrulePlainMini_Balloon_Activated", "HyrulePlainMini_Balloon_Finish",
		"Gerudo_Ch_Helmet_Ready", "Gerudo_Ch_Helmet_Activated", "Gerudo_Ch_Helmet_Finish",
		"Gerudo_Ch_FindingValetta_Ready", "Gerudo_Ch_FindingValetta_Activated", "Gerudo_Ch_FindingValetta_Finish",
		"Gerudo_Ch_SandWarm_Ready", "Gerudo_Ch_SandWarm_Activated", "Gerudo_Ch_SandWarm_Finish",
		"Gerudo_Ch_SnowMT_Ready", "Gerudo_Ch_SnowMT_Activated", "Gerudo_Ch_SnowMT_Finish",
		"Gerudo_Ch_Poison_Ready", "Gerudo_Ch_Poison_Activated", "Gerudo_Ch_Poison_Finish",
		"Gerudo_Ch_SecretClub_Ready", "Gerudo_Ch_SecretClub_Activated", "Gerudo_Ch_SecretClub_Finish",
		"GerudoMiniJewel_Ready", "GerudoMiniJewel_Activated", "GerudoMiniJewel_Finished",
		"Gerudo_Ch_SnowBoots_Ready", "Gerudo_Ch_SnowBoots_Activated", "Gerudo_Ch_SnowBoots_Finish",
		"OneHundred_Ready", "OneHundred_Activated", "OneHundred_Finish",
		"Gerudo_tsukamidake_Ready", "Gerudo_tsukamidake_Activated", "Gerudo_tsukamidake_Finish",
		"Gerudo_HorseBuyer_Ready", "Gerudo_HorseBuyer_Activated", "Gerudo_HorseBuyer_Finish",
		"Oasis_Drug_Challenge_Ready", "Oasis_Drug_Challenge_Activated", "Oasis_Drug_Challenge_Finish",
		"KorokMini_RodShiren_Ready", "KorokMini_RodShiren_Activated", "KorokMini_RodShiren_Finish",
		"KorokMini_KorokShiren_Ready", "KorokMini_KorokShiren_Activated", "KorokMini_KorokShiren_Finish",
		"KorokMini_RiddleShiren_Ready", "KorokMini_RiddleShiren_Activated", "KorokMini_RiddleShiren_Finish",
		"KorokMini_UMAShiren_Ready", "KorokMini_UMAShiren_Activated", "KorokMini_UMAShiren_Finish",
		"Bottle_Mes_Ready", "Bottle_Mes_Activated", "Bottle_Mes_Finish",
		"RinelSearch_Ready", "RinelSearch_Activated", "RinelSearch_Finish",
		"Giant_ZoraMini_Ready", "Giant_ZoraMini_Activated", "Giant_ZoraMini_Finish",
		"Zora_FlogMini_Ready", "Zora_FlogMini_Activated", "Zora_FlogMini_Finish",
		"ZoraMini_ReliefSearch_Ready", "ZoraMini_ReliefSearch_Activated", "ZoraMini_ReliefSearch_Finish",
		"ZoraMini_DiveChallenge_Ready", "ZoraMini_DiveChallenge_Activated", "ZoraMini_DiveChallenge_Finish",
		"ZoraMini_HarvestingStone_Ready", "ZoraMini_HarvestingStone_Activated", "ZoraMini_HarvestingStone_Finish",
		"ZoraMini_FlowedWife_Ready", "ZoraMini_FlowedWife_Activated", "ZoraMini_FlowedWife_Finish",
		"CompleteDungeon_Ready", "CompleteDungeon_Activated", "CompleteDungeon_Finish",
		"HateeluMini_Treasure_Ready", "HateeluMini_Treasure_Activated", "HateeluMini_Treasure_Finish",
		"MinamihateeluMini_touzoku_Ready", "MinamihateeluMini_touzoku_Activated", "MinamihateeluMini_touzoku_Finish",
		"HutagoHatago_Ch_001_Ready", "HutagoHatago_Ch_001_Activated", "HutagoHatago_Ch_001_Finish",
		"FironeMini_HeartPond_Ready", "FironeMini_HeartPond_Activated", "FironeMini_HeartPond_Finish",
		"FironeMini_GiantHorse_Ready", "FironeMini_GiantHorse_Activated", "FironeMini_GiantHorse_Finish",
		"FironeMini_HorseEnemy_Ready", "FironeMini_HorseEnemy_Activated", "FironeMini_HorseEnemy_Finish",
		"FironeMini_TerribleThunder_Ready", "FironeMini_TerribleThunder_Activated", "FironeMini_TerribleThunder_Finish",
		"TabantaBridgeMini_Sundial_Ready", "TabantaBridgeMini_Sundial_Activated", "TabantaBridgeMini_Sundial_Finish",
		"MarittaMini_BigWhales_Ready", "MarittaMini_BigWhales_Activated", "MarittaMini_BigWhales_Finish",
		"RiversideMini_CastleWeapon_Ready", "RiversideMini_CastleWeapon_Activated", "RiversideMini_CastleWeapon_Finish",
		"RiversideMini_RoyalRecipe_Ready", "RiversideMini_RoyalRecipe_Activated", "RiversideMini_RoyalRecipe_Finish",
		"isso_treasure_mini_Ready", "isso_treasure_mini_Activated", "isso_treasure_mini_Finish",
		"My_Hero_Ready", "My_Hero_Activated", "My_Hero_Finish",
		"Carnivorous_Boy_Ready", "Carnivorous_Boy_Activated", "Carnivorous_Boy_Finish",
		"HyruleDepthMini_WhiteHorse_Ready", "HyruleDepthMini_WhiteHorse_Activated", "HyruleDepthMini_WhiteHorse_Finish",
		"bf2_collabo_Ready", "bf2_collabo_Activated", "bf2_collabo_Finish"
		],
		MAIN_GROUPS:20,
		SIDE_GROUPS:90
	};
})();
