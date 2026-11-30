(() => {
'use strict';
const card=document.querySelector('.daily-quote');if(!card)return;
// Public-domain original texts. All translations below are original site translations.
const quotes=[
['学而时习之，不亦说乎？','Is it not a joy to learn and practice what you learn?','孔子 ·《论语·学而》','https://zh.wikisource.org/wiki/論語/學而','en'],
['千里之行，始于足下。','A journey of a thousand li begins beneath your feet.','老子 ·《道德经》第六十四章','https://zh.wikisource.org/wiki/道德經','en'],
['知之为知之，不知为不知，是知也。','To know what you know, and admit what you do not: that is knowledge.','孔子 ·《论语·为政》','https://zh.wikisource.org/wiki/論語/為政','en'],
['生于忧患，而死于安乐也。','Adversity gives life; complacency brings ruin.','孟子 ·《孟子·告子下》','https://zh.wikisource.org/wiki/孟子/告子下','en'],
['吾生也有涯，而知也无涯。','Our lives have bounds; knowledge has none.','庄子 ·《庄子·养生主》','https://zh.wikisource.org/wiki/莊子/養生主','en'],
['不积跬步，无以至千里。','Without gathering small steps, no journey of a thousand li is possible.','荀子 ·《荀子·劝学》','https://zh.wikisource.org/wiki/荀子/勸學','en'],
['采菊东篱下，悠然见南山。','Picking chrysanthemums by the eastern fence, I quietly glimpse the southern hills.','陶渊明 ·《饮酒》其五','https://zh.wikisource.org/wiki/飲酒_(陶淵明)','en'],
['盛年不重来，一日难再晨。','Youth will not come twice; a day has but one dawn.','陶渊明 ·《杂诗》其一','https://zh.wikisource.org/wiki/雜詩_(陶淵明)','en'],
['行到水穷处，坐看云起时。','I walk to where the waters end, then sit and watch the clouds arise.','王维 ·《终南别业》','https://zh.wikisource.org/wiki/終南別業','en'],
['明月松间照，清泉石上流。','Bright moonlight shines among the pines; clear water runs across the stones.','王维 ·《山居秋暝》','https://zh.wikisource.org/wiki/山居秋暝','en'],
['长风破浪会有时，直挂云帆济沧海。','A day will come to ride the wind and waves; I will raise my sail across the sea.','李白 ·《行路难》其一','https://zh.wikisource.org/wiki/行路難_(李白)','en'],
['天生我材必有用，千金散尽还复来。','The gifts I was born with shall find their use; spent gold may yet return.','李白 ·《将进酒》','https://zh.wikisource.org/wiki/將進酒_(李白)','en'],
['会当凌绝顶，一览众山小。','One day I shall reach the summit and see all other mountains small below.','杜甫 ·《望岳》','https://zh.wikisource.org/wiki/望嶽','en'],
['随风潜入夜，润物细无声。','Following the wind into the night, the rain nourishes all things without a sound.','杜甫 ·《春夜喜雨》','https://zh.wikisource.org/wiki/春夜喜雨','en'],
['海内存知己，天涯若比邻。','With a friend who understands us, the farthest shore feels near.','王勃 ·《送杜少府之任蜀州》','https://zh.wikisource.org/wiki/送杜少府之任蜀州','en'],
['沉舟侧畔千帆过，病树前头万木春。','A thousand sails pass the sunken boat; before the ailing tree, a forest greets spring.','刘禹锡 ·《酬乐天扬州初逢席上见赠》','https://zh.wikisource.org/wiki/酬樂天揚州初逢席上見贈','en'],
['不识庐山真面目，只缘身在此山中。','I cannot see Mount Lu in full, because I stand within its hills.','苏轼 ·《题西林壁》','https://zh.wikisource.org/wiki/題西林壁','en'],
['回首向来萧瑟处，归去，也无风雨也无晴。','Looking back at the windswept way, I go home: neither storm nor sunshine holds me.','苏轼 ·《定风波·莫听穿林打叶声》','https://zh.wikisource.org/wiki/定風波_(莫聽穿林打葉聲)','en'],
['人有悲欢离合，月有阴晴圆缺，此事古难全。','People part and meet in sorrow and joy; the moon waxes and wanes. Perfection has always been rare.','苏轼 ·《水调歌头·明月几时有》','https://zh.wikisource.org/wiki/水調歌頭_(明月幾時有)','en'],
['山重水复疑无路，柳暗花明又一村。','Past hills and winding streams, the road seems lost; beyond dark willows and bright flowers, another village.','陆游 ·《游山西村》','https://zh.wikisource.org/wiki/遊山西村','en'],
['纸上得来终觉浅，绝知此事要躬行。','Learning from the page remains incomplete; to know it deeply, put it into practice.','陆游 ·《冬夜读书示子聿》','https://zh.wikisource.org/wiki/冬夜讀書示子聿','en'],
['问渠那得清如许？为有源头活水来。','How does the pool remain so clear? Fresh water keeps flowing from its source.','朱熹 ·《观书有感》其一','https://zh.wikisource.org/wiki/觀書有感','en'],
['生存还是毁灭，这是个问题。','To be, or not to be: that is the question.','莎士比亚 ·《哈姆雷特》3.1','https://www.folger.edu/explore/shakespeares-works/hamlet/read/3/1/','zh'],
['世界是一座舞台。','All the world’s a stage.','莎士比亚 ·《皆大欢喜》2.7','https://www.folger.edu/explore/shakespeares-works/as-you-like-it/read/2/7/','zh'],
['我走进树林，因为我希望有意识地生活。','I went to the woods because I wished to live deliberately.','梭罗 ·《瓦尔登湖》Where I Lived, and What I Lived For','https://www.gutenberg.org/ebooks/205','zh'],
['永远不要模仿，坚守你自己。','Insist on yourself; never imitate.','爱默生 ·《自立》','https://www.gutenberg.org/ebooks/16643','zh'],
['障碍行动的事物，推动着行动；挡在路上的，成为道路。','What blocks our work can help our work advance; what bars the road can become part of our road.','马可·奥勒留 ·《沉思录》5.20（英文为本站据原义自译）','https://en.wikisource.org/wiki/The_Meditations_of_the_Emperor_Marcus_Antoninus','zh'],
['科学由事实构成，正如房屋由石头建成；但事实的堆积不是科学，正如石头的堆积不是房屋。','Science is built from facts as a house is built from stones; a heap of facts is no more a science than a heap of stones is a house.','庞加莱 ·《科学与假设》引言（英中均为本站自译）','https://www.gutenberg.org/ebooks/37157','zh'],
['我们不应忘记，当镭被发现时，没有人知道它会在医院中发挥作用。','We must not forget that when radium was discovered no one knew that it would prove useful in hospitals.','玛丽·居里 · Vassar College 演讲（1921）','https://en.wikisource.org/wiki/The_Discovery_of_Radium','zh'],
['如果我看得更远，那是因为我站在巨人的肩上。','If I have seen further it is by standing on the shoulders of Giants.','牛顿 · 致胡克的信（1675/6 年 2 月 5 日）','https://en.wikisource.org/wiki/Letter_from_Isaac_Newton_to_Robert_Hooke_(1675/6)','zh']
];
let current=-1,offset=0,day='',timer,changing=false;
function render(){const key=new Date(Date.now()+8*3600000).toISOString().slice(0,10);if(key!==day){day=key;offset=0;}let seed=0;for(const c of key)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;current=(seed%quotes.length+offset)%quotes.length;const [zh,en,source,url,translation]=quotes[current];card.querySelector('[data-quote-zh]').textContent=zh;card.querySelector('[data-quote-en]').textContent=en;const link=card.querySelector('[data-quote-source]');link.textContent=source;link.href=url;link.target='_blank';link.rel='noopener noreferrer';card.querySelector('[data-quote-translation]').textContent=translation==='en'?'英文为本站自译 · 公版原文见出处':'中文为本站自译 · 公版原文见出处';card.hidden=false;}
const button=document.querySelector('[data-quote-next]');if(button)button.addEventListener('click',()=>{if(changing)return;changing=true;card.classList.add('is-changing');setTimeout(()=>{offset++;render();card.classList.remove('is-changing');button.setAttribute('aria-label','换一句，当前第 '+(current+1)+' 条');changing=false;},matchMedia('(prefers-reduced-motion: reduce)').matches?0:180);});
card.querySelector('blockquote').setAttribute('aria-live','polite');render();timer=setInterval(render,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
})();
