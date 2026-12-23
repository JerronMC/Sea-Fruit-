'use strict';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
/* name|color|rarity|sound|skill1:kind|skill2:kind|skill3:kind|ultimate:kind|form
kinds: shot volley beam nova rain dash pull heal blink wall buff */
const RAR=['Common','Uncommon','Rare','Legendary','Mythical'];
const RARCOL=['#aab4c0','#4cc98a','#3ba7e0','#c56cf0','#ff5b6e'];
const FRUITS=`Rocket|#ff7a45|0|boom|Mini Rocket:shot|Boost Charge:dash|Cluster Volley:volley|Orbital Drop:rain
Spin|#b8d8e8|0|dash|Wind Disc:shot|Twirl Dash:dash|Cyclone:nova|Hurricane Pull:pull
Blade|#cfd6df|0|sword|Flying Edge:shot|Cleave Rush:dash|Blade Ring:nova|Thousand Cuts:volley
Spring|#8fe388|0|jump|Coil Punch:beam|Bounce Rush:dash|Recoil Burst:nova|Sky Pounce:rain
Bomb|#4a4f5c|0|boom|Toss Bomb:shot|Blast Step:dash|Self Burst:nova|Carpet Bombs:rain
Smoke|#9aa0a8|0|fire|Smoke Fist:beam|Haze Step:blink|Choking Cloud:nova|White Out:pull
Spike|#d9a066|1|sword|Quill Shot:volley|Spike Roll:dash|Thorn Field:wall|Needle Storm:rain
Flame|#ff6a1f|1|fire|Ember Bolts:volley|Blaze Rush:dash|Fire Pillar:nova|Sunfall:rain
Ice|#8ee3ff|1|ice|Frost Lances:volley|Glacier Wall:wall|Freeze Ring:nova|Ice Age:rain
Sand|#e6c677|1|fire|Sand Blade:shot|Dune Coffin:pull|Sandstorm:nova|Desert Grave:rain
Dark|#3a2352|1|dark|Void Grip:pull|Night Burst:nova|Abyss Orb:shot|Event Horizon:pull
Eagle|#c89b6a|1|beast|Gale Feathers:volley|Talon Dive:dash|Wing Gust:nova|Eagle Form:buff|wings
Diamond|#bff4ff|1|ice|Gem Shards:volley|Crystal Charge:dash|Prism Wall:wall|Diamond Body:buff
Light|#fff27a|2|holy|Photon Ray:beam|Flash Kick:blink|Radiant Burst:nova|Star Rain:rain
Rubber|#e86a92|2|punch|Stretch Fist:beam|Slingshot:dash|Gatling Barrage:volley|Overdrive:buff
Ghost|#c9b8ff|2|dark|Wisp Shot:shot|Phase Step:blink|Haunt Field:nova|Poltergeist:pull
Magma|#e8481c|2|fire|Magma Fist:shot|Lava Wall:wall|Eruption:nova|Meteor Rain:rain
Quake|#dfeaf5|3|boom|Tremor Punch:beam|Fault Line:wall|Seaquake:nova|World Crack:rain
Buddha|#ffc83d|3|holy|Palm Wave:beam|Lotus Leap:dash|Golden Bell:nova|Great Golden Form:buff|giant
Love|#ff8fc7|3|holy|Heart Arrow:shot|Charm Ring:pull|Rose Burst:nova|Mending Heart:heal
Creation|#7ae0c3|3|tech|Forged Spears:volley|Bulwark:wall|Hammer Fall:rain|Masterwork:buff
Spider|#e9e9f2|3|sword|Web Shot:shot|Silk Zip:blink|Thread Cage:pull|Puppet Storm:volley
Sound|#66d9ff|3|tech|Sonic Note:beam|Echo Step:blink|Bass Drop:nova|Encore:rain
Phoenix|#4fd8ff|3|fire|Azure Talons:volley|Healing Flame:heal|Rebirth Burst:nova|Phoenix Form:buff|wings
Portal|#8a6cff|3|teleport|Rift Cut:shot|Door Step:blink|Gate Pull:pull|Rift Cascade:rain
Lightning|#9fd0ff|3|zap|Spark Spear:beam|Bolt Step:blink|Thunder Ring:nova|Heaven Strike:rain
Pain|#ff4d5e|3|hit|Ache Orb:shot|Repel:nova|Attract:pull|Torment:beam
Blizzard|#d6f4ff|3|ice|Hail Volley:volley|Snow Drift:dash|Whiteout:nova|Endless Winter:rain
Gravity|#7b5cd6|4|dark|Crush Orb:shot|Singularity:pull|Heavy Field:nova|Meteorfall:rain
Mammoth|#b07a4f|4|beast|Tusk Charge:dash|Trunk Sweep:beam|Stampede:wall|Mammoth Form:buff|mammoth
T-Rex|#6fae4a|4|beast|Jaw Lunge:dash|Tail Sweep:nova|Primal Roar:beam|Rex Form:buff|rex
Dough|#f2ddb0|4|punch|Dough Fist:beam|Sticky Coil:pull|Roller Rush:dash|Kneading Storm:volley
Shadow|#2e2a55|4|dark|Shade Bats:volley|Shadow Swap:blink|Umbra Burst:nova|Eclipse:rain
Venom|#a45ce0|4|fire|Toxin Spit:volley|Hydra Head:beam|Poison Mire:nova|Venom Form:buff|horns
Gas|#b9e36b|4|fire|Gas Bolt:shot|Fume Jet:dash|Toxic Bloom:nova|Choke Storm:rain
Spirit|#7dffd4|4|holy|Twin Souls:volley|Spirit Heal:heal|Soul Chain:pull|Ancestor Wrath:rain
Tiger|#f29a38|4|beast|Claw Slash:shot|Pounce:dash|Roar Wave:nova|Tiger Form:buff|tiger
Yeti|#a9d4f5|4|beast|Snow Boulder:shot|Avalanche Rush:dash|Frost Howl:nova|Yeti Form:buff|yeti
Magnet|#e0525f|4|tech|Iron Rail:beam|Polarity:pull|Scrap Burst:nova|Metal Meteor:rain
Kitsune|#5fb8ff|4|fire|Foxfire:volley|Spirit Leap:blink|Nine Flames:nova|Fox Form:buff|fox
Control|#59e6e6|4|tech|Room Slash:beam|Swap:blink|Levitate:pull|Grand Surgery:rain
Dragon|#3fcf7a|4|beast|Dragon Breath:beam|Sky Rush:dash|Tail Quake:nova|Dragon Form:buff|dragon`.split('\n').map((l,i)=>{const p=l.split('|');
return{id:i,name:p[0],col:p[1],c:hex(p[1]),rar:+p[2],snd:p[3],skills:p.slice(4,8).map(s=>{const [n,k]=s.split(':');return{n,k}}),form:p[8]||'',
price:[5e3,25e3,120e3,900e3,2.5e6][+p[2]]+i*1000,fly:['wings','dragon','fox'].includes(p[8])||['Light','Flame','Magma','Dark','Smoke'].includes(p[0])}});
/* island: name,x,z,radius,ground color,theme,enemy,level */
const I=(n,x,z,r,col,th,foe,lv,boss)=>({n,x,z,r,c:hex(col),th,foe,lv,boss});
const SEAS=[
{n:'First Sea',need:{lv:1,money:0},isl:[I('Starter Cove',0,0,32,'#77c266','village','Dock Thug',1,'Gorgo the Dockmaster'),I('Jungle Island',120,30,34,'#3e9a4b','jungle','Jungle Brute',60,'Vine King Ruk'),I('Desert Island',60,-140,36,'#e8c87e','desert','Sand Raider',180,'Pharaoh Zahir'),I('Frozen Village',-130,-70,34,'#e8f4ff','snow','Frost Bandit',350,'Matron Hailstone'),I('Marine Fortress',-90,120,38,'#9aa3ad','fort','Navy Guard',550,'Commodore Vance'),I('Sakura Shrine',75,150,32,'#8fce7a','sakura','Ronin Stray',650,'Blossom Shogun'),I('Mushroom Grove',-175,40,30,'#6fa85a','mushroom','Spore Imp',120,'Mother Morel'),I('Crystal Lagoon',175,-80,30,'#9fd8e8','crystal','Shard Golem',450,'Prism Colossus')]},
{n:'Second Sea',need:{lv:800,money:1e5},isl:[I('Harbor of Kings',0,0,34,'#b9b09a','village','Privateer',800,'Admiral Quill'),I('Castle on the Sea',130,-40,40,'#8c8f99','castle','Black Knight',950,'Sir Morrow'),I('Volcano Island',-120,-110,38,'#5a3a36','volcano','Ash Warrior',1100,'Cinder Tyrant'),I('Underwater City',-110,100,34,'#2f8f9d','coral','Deep Diver',1250,'Tide Empress'),I('Custom Raid Island',70,140,30,'#6b4a8c','raid','Raid Phantom',1350,'Phantom Regent'),I('Candy Atoll',40,-160,30,'#ffb6cf','candy','Sugar Bandit',850,'Baron Brittle'),I('Toxic Marsh',170,80,28,'#57683a','swamp','Bog Fiend',1180,'Murk Hydra'),I('Neon Foundry',-185,0,28,'#3d4658','tech','Rogue Drone',1420,'Core Overseer')]},
{n:'Third Sea',need:{lv:1500,money:1e6},isl:[I('Skyport',0,0,34,'#d9d2f0','village','Sky Pirate',1500,'Captain Aurel'),I('Floating Island',120,70,32,'#8fd68a','float','Cloud Sentinel',1700,'Seraph Nimbus'),I('Secret Island',-150,30,28,'#355c4a','jungle','Hidden Assassin',1900,'The Silent Blade'),I('Dungeon Ruins',40,-150,36,'#55505f','castle','Crypt Keeper',2100,'Lich Warden'),I('Dragon Throne',-80,-150,40,'#7a2e3a','volcano','Throne Guard',2300,'Emperor Ignarax'),I('Lantern Graveyard',-30,155,32,'#4a5248','grave','Restless Knight',1600,'The Hollow Duke'),I('Prism Citadel',175,-60,30,'#b9a8e8','crystal','Glass Sentinel',2000,'Queen Iridia'),I('Eternal Blossom',-155,140,30,'#b8dca0','sakura','Ghost Samurai',2450,'The Last Sensei')]}];
/* name,type,price,damage */
const GEAR=[['Fists','style',0,1],['Tide Kick','style',5e4,1.5],['Ember Palm','style',5e5,2.2],['Dragon Step Art','style',3e6,3.2],
['Cutlass','sword',8e3,1.4],['Moonfang Katana','sword',15e4,2],['Stormcleaver','sword',1e6,2.9],['Abyssal Greatsword','sword',5e6,3.8],
['Flintlock','gun',12e3,1.1],['Twin Barrels','gun',2e5,1.8],['Thunder Cannon','gun',2e6,3],
['Dune Cape','acc',2e4,0],['Captain Coat','acc',25e4,0],['Horned Helm','acc',8e5,0],['Halo','acc',3e6,0]];
const RACES=[['Human','Balanced: +10% damage'],['Tidefolk','Fast swimming, +15% health'],['Skyborn','Higher jumps, third jump'],['Beastkin','+20% run speed'],['Ironclad','Take 20% less damage'],['Lumen','Skills recharge 20% faster']];
const PASSES=[['2x Money',800],['2x EXP',800],['2x Mastery',600],['Fruit Storage +20',400],['Fast Boat',300],['VIP Title',200]];
const CODES={SEAFRUIT:{money:5e4,gems:100},JERRON:{money:1e5,gems:250},SAIL2026:{gems:150,xp2:600},FREESPIN:{spins:3},RESET:{reset:1}};
const TITLES=[['Rookie',s=>true],['Brawler',s=>s.kills>=50],['Boss Hunter',s=>s.bossKills>=5],['Fruit Collector',s=>Object.keys(s.seen).length>=10],['Sea Legend',s=>s.lv>=1500],['Infamous',s=>s.bounty>=1e6]];
